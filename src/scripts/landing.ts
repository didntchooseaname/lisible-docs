// Landing interactions: the style specimen (a vertical tablist) and the copyable commands.
// Every handler is delegated from the document so it survives Astro view-transition swaps.

const navigationKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function styleTabs(list: Element): HTMLButtonElement[] {
  return Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
}

function panelFor(tab: HTMLElement): HTMLElement | null {
  const id = tab.getAttribute("aria-controls");
  return id ? document.getElementById(id) : null;
}

/** The capture that matches the current theme; the other one stays display: none. */
function visibleShot(panel: HTMLElement): HTMLImageElement | null {
  const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
  return panel.querySelector<HTMLImageElement>(`.landing-shot--${theme} img`);
}

/** Start loading a style's capture before it is shown (hover, focus, selection). */
function warm(tab: HTMLElement): void {
  const panel = panelFor(tab);
  const image = panel ? visibleShot(panel) : null;
  if (image && image.loading !== "eager") image.loading = "eager";
}

function settle(image: HTMLImageElement | null): Promise<void> {
  if (!image || image.complete) return Promise.resolve();
  const decoded = image.decode().catch(() => undefined);
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 350));
  return Promise.race([decoded, timeout]);
}

function selectStyle(tab: HTMLButtonElement, focus = false): void {
  const list = tab.closest('[role="tablist"]');
  if (!list) return;
  if (focus) tab.focus();
  if (tab.getAttribute("aria-selected") === "true") return;

  warm(tab);
  const swap = async () => {
    for (const item of styleTabs(list)) {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
      const panel = panelFor(item);
      if (panel) panel.hidden = !active;
    }
    // Hold the old frame on screen until the new capture can paint, so the swap never flashes empty.
    const panel = panelFor(tab);
    await settle(panel ? visibleShot(panel) : null);
  };

  if (!reducedMotion() && typeof document.startViewTransition === "function") {
    document.startViewTransition(swap);
  } else {
    void swap();
  }
}

function styleTabFrom(target: EventTarget | null): HTMLButtonElement | null {
  return target instanceof Element
    ? target.closest<HTMLButtonElement>('[data-landing-styles] [role="tab"]')
    : null;
}

async function copyCommand(button: HTMLButtonElement): Promise<void> {
  const code = button.parentElement?.querySelector("code");
  const command = code?.textContent?.trim();
  if (!code || !command) return;
  const status = document.querySelector<HTMLElement>("[data-copy-status]");

  try {
    await navigator.clipboard.writeText(command);
  } catch {
    // Clipboard refused (insecure context, permissions): select the command so Ctrl/Cmd + C works.
    const selection = window.getSelection();
    selection?.selectAllChildren(code);
    return;
  }

  button.dataset.copied = "true";
  if (status) status.textContent = button.dataset.done ?? "";
  window.clearTimeout(Number(button.dataset.copyTimer));
  button.dataset.copyTimer = String(window.setTimeout(() => {
    delete button.dataset.copied;
    if (status) status.textContent = "";
  }, 1800));
}

function showPlatformShortcut(): void {
  const apple = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  if (!apple) return;
  for (const key of document.querySelectorAll<HTMLElement>("[data-shortcut]")) key.textContent = "⌘ K";
}

document.addEventListener("click", (event) => {
  const tab = styleTabFrom(event.target);
  if (tab) {
    selectStyle(tab);
    return;
  }
  const copy = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-copy]") : null;
  if (copy) void copyCommand(copy);
});

document.addEventListener("keydown", (event) => {
  if (!navigationKeys.has(event.key)) return;
  const tab = styleTabFrom(event.target);
  const list = tab?.closest('[role="tablist"]');
  if (!tab || !list) return;
  event.preventDefault();
  const tabs = styleTabs(list);
  const index = tabs.indexOf(tab);
  const step = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
  const next = event.key === "Home"
    ? 0
    : event.key === "End"
      ? tabs.length - 1
      : (index + step + tabs.length) % tabs.length;
  selectStyle(tabs[next]!, true);
});

for (const type of ["pointerover", "focusin"] as const) {
  document.addEventListener(type, (event) => {
    const tab = styleTabFrom(event.target);
    if (tab) warm(tab);
  });
}

/**
 * Once the page has loaded and gone idle, fetch the other captures in the reader's theme so a
 * style switch never waits on the network. Skipped when the browser asks to save data.
 */
function preloadCaptures(): void {
  const tabs = document.querySelectorAll<HTMLElement>('[data-landing-styles] [role="tab"]');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (tabs.length === 0 || connection?.saveData) return;
  const run = () => {
    for (const tab of tabs) warm(tab);
  };
  const idle = () => ("requestIdleCallback" in window
    ? window.requestIdleCallback(run, { timeout: 4000 })
    : window.setTimeout(run, 2000));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

function initLanding(): void {
  showPlatformShortcut();
  preloadCaptures();
}

initLanding();
document.addEventListener("astro:page-load", initLanding);
