/**
 * Previewer controller. The page renders every control on the server; this script keeps one
 * settings object in sync with the controls, the URL, local storage and two iframes.
 *
 * Two frames are double-buffered: a variant switch loads the new build in the hidden frame and
 * swaps only once it reports "ready", so the previous variant stays on screen meanwhile.
 * Everything else (theme, accent, identity, layout options) is pushed to the frames as a
 * "settings" message and applied live by the preview runtime, without a reload.
 */
import {
  PREVIEW_CHANNEL,
  PREVIEW_PROTOCOL_VERSION,
  isPreviewEnvelope,
  isPreviewSettings,
  type PreviewFrameMessage,
  type PreviewManifestV1,
  type PreviewSettingsV1,
  type PreviewVariantManifest,
} from "../../vendor/lisible/shared/preview/protocol";
import type { PublicVariant } from "../../vendor/lisible/shared/variants";
import { PAGE_ORDER, type PageKey, type PreviewerLocale } from "@/components/previewer/copy";
import { circularThemeTransition } from "@/lib/theme-transition";

type Runtime = {
  loading: string;
  error: string;
  manifestError: string;
  share: string;
  copied: string;
  copyFailed: string;
  descriptions: Record<PublicVariant, string>;
  names: Record<PublicVariant, string>;
  title: string;
};

const STORAGE_KEY = "lisible-previewer:v1";
const DEFAULT_ACCENT = "#22c55e";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const FRAME_TIMEOUT = 12_000;
const STATUS_DELAY = 350;

function defaults(locale: PreviewerLocale): PreviewSettingsV1 {
  return {
    version: 1,
    variant: "organique",
    path: locale === "fr" ? "/" : "/en/",
    locale,
    theme: "system",
    accent: DEFAULT_ACCENT,
    title: "Lisible",
    author: "Lisible",
    density: "comfortable",
    coverPosition: "down",
    covers: true,
    featured: true,
    relatedPosts: true,
    motion: "full",
    viewport: "responsive",
  };
}

function storedAppearance(): Pick<PreviewSettingsV1, "theme" | "accent"> {
  try {
    const theme = localStorage.getItem("theme");
    const accent = localStorage.getItem("accent");
    return {
      theme: theme === "light" || theme === "dark" ? theme : "system",
      accent: accent && HEX_COLOR.test(accent) ? accent.toLowerCase() : DEFAULT_ACCENT,
    };
  } catch {
    return { theme: "system", accent: DEFAULT_ACCENT };
  }
}

function booleanParam(value: string | null, fallback: boolean): boolean {
  return value === "1" ? true : value === "0" ? false : fallback;
}

/** Full shared links carry pv=1; the landing's short link only names a variant. */
function settingsFromUrl(fallback: PreviewSettingsV1): PreviewSettingsV1 | null {
  const query = new URLSearchParams(window.location.search);
  if (query.get("pv") !== "1") {
    const variant = query.get("variant");
    return isPreviewSettings({ ...fallback, variant }) ? { ...fallback, variant: variant as PublicVariant } : null;
  }
  const candidate = {
    ...fallback,
    variant: query.get("variant") ?? fallback.variant,
    path: query.get("path") ?? fallback.path,
    locale: query.get("locale") ?? fallback.locale,
    theme: query.get("theme") ?? fallback.theme,
    accent: query.get("accent") ?? fallback.accent,
    title: query.get("title") ?? fallback.title,
    author: query.get("author") ?? fallback.author,
    density: query.get("density") ?? fallback.density,
    coverPosition: query.get("cover") ?? fallback.coverPosition,
    covers: booleanParam(query.get("covers"), fallback.covers),
    featured: booleanParam(query.get("featured"), fallback.featured),
    relatedPosts: booleanParam(query.get("related"), fallback.relatedPosts),
    motion: query.get("motion") ?? fallback.motion,
    viewport: query.get("viewport") ?? fallback.viewport,
  };
  return isPreviewSettings(candidate) ? candidate : null;
}

function settingsQuery(settings: PreviewSettingsV1): string {
  return new URLSearchParams({
    pv: "1",
    variant: settings.variant,
    path: settings.path,
    locale: settings.locale,
    theme: settings.theme,
    accent: settings.accent,
    title: settings.title,
    author: settings.author,
    density: settings.density,
    cover: settings.coverPosition,
    covers: settings.covers ? "1" : "0",
    featured: settings.featured ? "1" : "0",
    related: settings.relatedPosts ? "1" : "0",
    motion: settings.motion,
    viewport: settings.viewport,
  }).toString();
}

function relativeRoute(route: string, basePath: string): string {
  if (!route.startsWith(basePath)) return "/";
  return `/${route.slice(basePath.length)}`.replace(/\/+/g, "/");
}

function frameSrc(variant: PreviewVariantManifest, path: string): string {
  const clean = path.replace(/^\/+/, "");
  return `${variant.basePath}${clean}${clean && !clean.endsWith("/") ? "/" : ""}?preview=1&v=${variant.buildHash.slice(0, 16)}`;
}

/** Same contrast floor as the site header script and the blog runtime. */
function accessibleAccent(hex: string, dark: boolean): { accent: string; foreground: string } {
  const value = Number.parseInt(hex.slice(1), 16);
  let rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const luminance = (channels: number[]) => {
    const linear = channels.map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
  };
  const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  for (let index = 0; index < 60; index += 1) {
    if (dark ? contrast(luminance(rgb), 0) >= 3 : contrast(luminance(rgb), 1) >= 4.5) break;
    rgb = rgb.map((channel) => dark
      ? Math.min(255, Math.round(channel + (255 - channel) * 0.06) + 1)
      : Math.max(0, Math.round(channel * 0.94) - 1));
  }
  return {
    accent: `rgb(${rgb.join(" ")})`,
    foreground: contrast(luminance(rgb), 0) >= 4.5 ? "#000000" : "#ffffff",
  };
}

function start(app: HTMLElement): void {
  const locale: PreviewerLocale = app.dataset.locale === "en" ? "en" : "fr";
  const text = JSON.parse(app.dataset.runtime ?? "{}") as Runtime;
  const $ = <T extends Element>(selector: string) => app.querySelector<T>(selector);
  const form = $<HTMLFormElement>("[data-settings-form]")!;
  const frames = Array.from(app.querySelectorAll<HTMLIFrameElement>("[data-frame]")) as [HTMLIFrameElement, HTMLIFrameElement];
  const device = $<HTMLElement>("[data-device]")!;
  const empty = $<HTMLElement>("[data-empty]")!;
  const status = $<HTMLElement>("[data-status]")!;
  const statusText = $<HTMLElement>("[data-status-text]")!;
  const statusSpinner = $<HTMLElement>("[data-status-spinner]")!;
  const retryButton = $<HTMLButtonElement>("[data-retry]")!;
  const pageSelect = $<HTMLSelectElement>('select[name="page"]')!;
  const variantNote = $<HTMLElement>("[data-variant-note]");
  const colorInput = $<HTMLInputElement>('input[name="custom-accent"]')!;
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  // State.
  let manifest: PreviewManifestV1 | null = null;
  const slots: Array<{ variant: PublicVariant | null; ready: boolean }> = [
    { variant: null, ready: false },
    { variant: null, ready: false },
  ];
  let active = 0;
  let pending: number | null = null;
  let framePath = "";
  let frameTimer = 0;
  let statusTimer = 0;

  let settings = (() => {
    let fallback = defaults(locale);
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (isPreviewSettings(stored)) fallback = { ...stored, locale, path: stored.locale === locale ? stored.path : defaults(locale).path };
    } catch {}
    fallback = { ...fallback, ...storedAppearance() };
    return settingsFromUrl(fallback) ?? fallback;
  })();

  const activeVariant = () => manifest?.variants.find((variant) => variant.id === settings.variant) ?? null;

  const post = (index: number, message: Record<string, unknown>) => {
    frames[index].contentWindow?.postMessage(
      { channel: PREVIEW_CHANNEL, version: PREVIEW_PROTOCOL_VERSION, ...message },
      window.location.origin,
    );
  };

  const currentPage = (): PageKey | "" => {
    const variant = activeVariant();
    if (!variant) return "home";
    return PAGE_ORDER.find((page) => relativeRoute(variant.routes[settings.locale][page], variant.basePath) === settings.path) ?? "";
  };

  /** The FR/EN links reopen the previewer in the other language on the matching page. */
  const localeHref = (target: PreviewerLocale) => {
    const variant = activeVariant();
    const page = currentPage() || "home";
    const path = variant ? relativeRoute(variant.routes[target][page], variant.basePath) : defaults(target).path;
    return `${target === "fr" ? "/preview/" : "/en/preview/"}?${settingsQuery({ ...settings, locale: target, path })}`;
  };

  // Rendering of the state into the controls, the device and the chrome.
  const syncControls = () => {
    for (const element of Array.from(app.querySelectorAll<HTMLInputElement>('input[type="radio"]'))) {
      const key = element.name as keyof PreviewSettingsV1;
      if (key in settings) element.checked = String(settings[key]) === element.value;
    }
    for (const name of ["covers", "featured", "relatedPosts"] as const) {
      const toggle = form.elements.namedItem(name) as HTMLInputElement | null;
      if (toggle) toggle.checked = settings[name];
    }
    for (const name of ["title", "author"] as const) {
      const input = form.elements.namedItem(name) as HTMLInputElement | null;
      // Keep an emptied field empty while it is being edited; the frame still gets the fallback.
      if (input && document.activeElement !== input) input.value = settings[name];
    }
    const preset = app.querySelector<HTMLInputElement>(`input[name="accent"][value="${settings.accent}"]`);
    colorInput.value = settings.accent;
    colorInput.closest("label")?.toggleAttribute("data-active", !preset);
    pageSelect.value = currentPage();
    device.dataset.viewport = settings.viewport;
    if (variantNote) variantNote.textContent = text.descriptions[settings.variant] ?? "";
    for (const link of Array.from(app.querySelectorAll<HTMLAnchorElement>("[data-locale-link]"))) {
      link.href = localeHref(link.dataset.localeLink === "en" ? "en" : "fr");
    }
  };

  const applyAppearance = () => {
    const dark = settings.theme === "dark" || (settings.theme === "system" && media.matches);
    const root = document.documentElement;
    const colors = accessibleAccent(settings.accent, dark);
    root.classList.toggle("dark", dark);
    root.dataset.theme = settings.theme;
    root.dataset.resolvedTheme = dark ? "dark" : "light";
    root.style.colorScheme = dark ? "dark" : "light";
    root.style.backgroundColor = dark ? "#000000" : "#ffffff";
    root.style.setProperty("--accent", colors.accent);
    root.style.setProperty("--ring", colors.accent);
    root.style.setProperty("--accent-foreground", colors.foreground);
    try {
      if (settings.theme === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", settings.theme);
      localStorage.setItem("accent", settings.accent);
    } catch {}
  };

  const persist = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${settingsQuery(settings)}`);
  };

  // Status: shown only while something takes long enough to notice, or on failure.
  const setStatus = (state: "idle" | "loading" | "error", message = "") => {
    window.clearTimeout(statusTimer);
    if (state === "idle") {
      status.hidden = true;
      statusText.textContent = "";
      return;
    }
    const show = () => {
      status.dataset.state = state;
      statusText.textContent = message;
      statusSpinner.hidden = state !== "loading";
      retryButton.hidden = state !== "error";
      status.hidden = false;
    };
    if (state === "loading") statusTimer = window.setTimeout(show, STATUS_DELAY);
    else show();
  };

  // The failed frame stays pending, so Retry reloads it while the previous variant stays visible.
  const fail = (message: string) => {
    window.clearTimeout(frameTimer);
    if (!slots[active]!.ready) {
      empty.hidden = false;
      empty.querySelector("[data-empty-text]")!.textContent = message;
      empty.querySelector(".pv-spinner")?.setAttribute("hidden", "");
    }
    setStatus("error", message);
  };

  const load = (index: number, force = false) => {
    const variant = activeVariant();
    if (!variant) return;
    slots[index] = { variant: variant.id, ready: false };
    const src = frameSrc(variant, settings.path);
    frames[index].src = force ? `${src}&retry=${Date.now()}` : src;
    frames[index].title = `${text.names[variant.id]} - ${text.title}`;
    window.clearTimeout(frameTimer);
    frameTimer = window.setTimeout(() => fail(text.error), FRAME_TIMEOUT);
    setStatus("loading", text.loading);
  };

  /** Shows the selected variant, preloading it in the hidden frame when another is on screen. */
  const showVariant = () => {
    if (!manifest) return;
    if (!frames[active].getAttribute("src")) {
      load(active);
      return;
    }
    if (slots[active]!.variant === settings.variant) {
      if (pending !== null) {
        pending = null;
        window.clearTimeout(frameTimer);
        setStatus("idle");
      }
      return;
    }
    const target = active === 0 ? 1 : 0;
    if (pending === target && slots[target]!.variant === settings.variant) return;
    pending = target;
    load(target);
  };

  const activate = (index: number) => {
    active = index;
    pending = null;
    frames.forEach((frame, position) => {
      const current = position === index;
      frame.classList.toggle("is-active", current);
      frame.tabIndex = current ? 0 : -1;
      frame.toggleAttribute("aria-hidden", !current);
    });
    empty.hidden = true;
    window.clearTimeout(frameTimer);
    setStatus("idle");
  };

  const update = (patch: Partial<PreviewSettingsV1>) => {
    const previous = settings;
    settings = { ...settings, ...patch };
    if (settings.theme !== previous.theme || settings.accent !== previous.accent) applyAppearance();
    persist();
    syncControls();
    for (const index of [0, 1]) if (slots[index]!.ready) post(index, { type: "settings", settings });
    if (settings.variant !== previous.variant) showVariant();
    else if (settings.path !== previous.path && slots[active]!.ready && framePath !== settings.path) {
      post(active, { type: "navigate", path: settings.path });
    }
  };

  // Frame messages.
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || !isPreviewEnvelope(event.data)) return;
    const index = frames.findIndex((frame) => frame.contentWindow === event.source);
    if (index === -1) return;
    const message = event.data as PreviewFrameMessage;
    if (message.type === "ready") {
      slots[index]!.ready = true;
      post(index, { type: "settings", settings });
      // The visible frame also re-announces itself after in-frame navigation; that must not
      // cancel a variant switch still loading in the other frame.
      if (index === pending || (index === active && pending === null)) {
        framePath = message.path;
        activate(index);
      }
      return;
    }
    if (message.type === "route" && index === active) {
      framePath = message.path;
      const nextLocale: PreviewerLocale = message.path.startsWith("/en/") ? "en" : "fr";
      if (settings.path !== message.path || settings.locale !== nextLocale) update({ path: message.path, locale: nextLocale });
      return;
    }
    if (message.type === "error" && (index === active || index === pending)) fail(message.message || text.error);
  });

  // Controls.
  form.addEventListener("submit", (event) => event.preventDefault());

  app.addEventListener("change", (event) => {
    const input = event.target;
    if (input instanceof HTMLSelectElement && input.name === "page") {
      const variant = activeVariant();
      if (variant && input.value) update({ path: relativeRoute(variant.routes[settings.locale][input.value as PageKey], variant.basePath) });
      return;
    }
    if (!(input instanceof HTMLInputElement)) return;
    if (input.type === "checkbox") {
      update({ [input.name]: input.checked } as Partial<PreviewSettingsV1>);
      return;
    }
    if (input.type !== "radio") return;
    if (input.name === "theme") {
      const next = input.value as PreviewSettingsV1["theme"];
      const resolves = (theme: PreviewSettingsV1["theme"]) => theme === "dark" || (theme === "system" && media.matches);
      const origin = input.closest("label") ?? input;
      if (resolves(next) === resolves(settings.theme)) update({ theme: next });
      else circularThemeTransition(origin, () => update({ theme: next }));
      return;
    }
    update({ [input.name]: input.value } as Partial<PreviewSettingsV1>);
  });

  app.addEventListener("input", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.name === "custom-accent" && HEX_COLOR.test(input.value)) update({ accent: input.value.toLowerCase() });
    if (input.name === "title" || input.name === "author") update({ [input.name]: input.value.trim() || "Lisible" });
  });

  retryButton.addEventListener("click", () => {
    if (!manifest) {
      window.location.reload();
      return;
    }
    load(pending ?? active, true);
    if (pending === null && !slots[active]!.ready) empty.hidden = false;
  });

  $<HTMLButtonElement>("[data-reset]")?.addEventListener("click", () => {
    const variant = activeVariant();
    const base = defaults(locale);
    update({ ...base, path: variant ? relativeRoute(variant.routes[locale].home, variant.basePath) : base.path });
  });

  const shareButton = $<HTMLButtonElement>("[data-share]");
  const shareLabel = $<HTMLElement>("[data-share-label]");
  const announce = $<HTMLElement>("[data-announce]");
  shareButton?.addEventListener("click", async () => {
    let message = text.copied;
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      message = text.copyFailed;
    }
    shareButton.toggleAttribute("data-copied", message === text.copied);
    if (shareLabel) shareLabel.textContent = message === text.copied ? text.copied : text.share;
    if (announce) announce.textContent = message;
    window.setTimeout(() => {
      shareButton.removeAttribute("data-copied");
      if (shareLabel) shareLabel.textContent = text.share;
      if (announce) announce.textContent = "";
    }, 2000);
  });

  // An emptied identity field shows the fallback again once it loses focus.
  form.addEventListener("focusout", () => syncControls());

  app.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("[data-locale-link]");
    if (!link) return;
    try {
      localStorage.setItem("lisible-locale", link.dataset.localeLink === "en" ? "en" : "fr");
    } catch {}
  });

  // Settings drawer (below 64rem): modal behaviour with focus moved in and restored on close.
  const drawer = $<HTMLElement>("[data-settings]")!;
  const scrim = $<HTMLElement>("[data-settings-scrim]")!;
  const opener = $<HTMLButtonElement>("[data-settings-open]")!;
  const outside = [".pv-header", ".pv-toolbar", ".pv-canvas"]
    .map((selector) => app.querySelector<HTMLElement>(selector))
    .filter((element): element is HTMLElement => element !== null);
  const setDrawer = (open: boolean) => {
    drawer.toggleAttribute("data-open", open);
    scrim.hidden = !open;
    opener.setAttribute("aria-expanded", String(open));
    for (const element of outside) element.inert = open;
    if (open) $<HTMLButtonElement>("[data-settings-close]")?.focus();
    else opener.focus();
  };
  opener.addEventListener("click", () => setDrawer(true));
  $<HTMLButtonElement>("[data-settings-close]")?.addEventListener("click", () => setDrawer(false));
  scrim.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawer.hasAttribute("data-open")) setDrawer(false);
  });
  window.matchMedia("(min-width: 64rem)").addEventListener("change", (event) => {
    if (event.matches && drawer.hasAttribute("data-open")) setDrawer(false);
  });

  // Appearance follows the OS while the theme is "system", and other tabs' theme changes.
  media.addEventListener("change", () => {
    if (settings.theme === "system") applyAppearance();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== "theme" && event.key !== "accent") return;
    const appearance = storedAppearance();
    if (appearance.theme !== settings.theme || appearance.accent !== settings.accent) update(appearance);
  });

  // Boot.
  applyAppearance();
  persist();
  syncControls();

  fetch("/_previews/manifest.json", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<PreviewManifestV1>;
    })
    .then((value) => {
      if (value.version !== 1 || value.variants.length === 0) throw new Error("Invalid preview manifest");
      manifest = value;
      const variant = value.variants.find((entry) => entry.id === settings.variant) ?? value.variants[0]!;
      const known = Object.values(variant.routes[settings.locale]).map((route) => relativeRoute(route, variant.basePath));
      if (variant.id !== settings.variant || !known.includes(settings.path)) {
        settings = { ...settings, variant: variant.id, path: relativeRoute(variant.routes[settings.locale].home, variant.basePath) };
        persist();
      }
      const source = $<HTMLAnchorElement>("[data-source]");
      if (source) {
        source.href = `https://github.com/${value.source.repository}/commit/${value.source.sha}`;
        source.querySelector("[data-source-sha]")!.textContent = value.source.sha.slice(0, 7);
        source.hidden = false;
      }
      syncControls();
      showVariant();
    })
    .catch(() => fail(text.manifestError));
}

const app = document.querySelector<HTMLElement>("[data-previewer]");
if (app) start(app);
