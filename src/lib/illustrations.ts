/**
 * Data of the documentation illustrations, shared by src/components/Illustration.astro (the
 * drawing) and the llms-full.txt export (a plain-text version of each figure).
 */
import type { Locale } from "@/i18n/ui";

type Tone = "accent" | "default";
export interface FlowNode {
  label: string;
  detail?: string;
  tone?: Tone;
  code?: boolean;
}
export interface FlowLink {
  label?: string;
  /** A return path: the string labels it, an empty string draws an unlabelled return arrow. */
  back?: string;
}
export interface Flow {
  kind: "flow";
  title: string;
  caption: string;
  stages: Array<FlowNode | FlowNode[]>;
  links: FlowLink[];
}
export interface PageMock {
  kind: "page";
  title: string;
  caption: string;
  staticLabel: string;
  islands: { header: [string, string]; aside: [string, string]; footer: [string, string] };
}
export type Figure = Flow | PageMock;

export const figures = {
  overview: {
    fr: {
      kind: "flow",
      title: "Des fichiers au site publié",
      caption: "Le contenu et la configuration passent par la variante active ; le build produit du HTML statique et quelques îlots interactifs.",
      stages: [
        [
          { label: "Contenu partagé", detail: "MDX par défaut" },
          { label: "Configuration", detail: "lisible.config.json" },
        ],
        { label: "Variante active", detail: "une parmi six", tone: "accent" },
        [
          { label: "HTML statique", detail: "sans JavaScript" },
          { label: "Îlots interactifs", detail: "hydratés à la demande", tone: "accent" },
        ],
        { label: "dist/", detail: "site prêt à servir", code: true },
      ],
      links: [{ label: "collection Astro" }, { label: "build" }, {}],
    },
    en: {
      kind: "flow",
      title: "From files to the published site",
      caption: "Content and configuration go through the active variant; the build outputs static HTML and a few interactive islands.",
      stages: [
        [
          { label: "Shared content", detail: "MDX by default" },
          { label: "Configuration", detail: "lisible.config.json" },
        ],
        { label: "Active variant", detail: "one of six", tone: "accent" },
        [
          { label: "Static HTML", detail: "no JavaScript" },
          { label: "Interactive islands", detail: "hydrated on demand", tone: "accent" },
        ],
        { label: "dist/", detail: "ready to serve", code: true },
      ],
      links: [{ label: "Astro collection" }, { label: "build" }, {}],
    },
  },
  islands: {
    fr: {
      kind: "page",
      title: "Une page en îlots",
      caption: "La page entière est du HTML rendu au build. Seuls les îlots chargent du JavaScript, chacun au moment indiqué par sa directive.",
      staticLabel: "HTML statique, rendu au build",
      islands: {
        header: ["Thème", "client:load"],
        aside: ["Recherche", "client:idle"],
        footer: ["Diagramme", "client:visible"],
      },
    },
    en: {
      kind: "page",
      title: "A page made of islands",
      caption: "The whole page is HTML rendered at build time. Only the islands load JavaScript, each at the moment its directive names.",
      staticLabel: "Static HTML, rendered at build time",
      islands: {
        header: ["Theme", "client:load"],
        aside: ["Search", "client:idle"],
        footer: ["Diagram", "client:visible"],
      },
    },
  },
  "article-flow": {
    fr: {
      kind: "flow",
      title: "Le parcours d’un article",
      caption: "Chaque étape reçoit une sortie typée de la précédente ; Pagefind indexe les pages statiques à la fin du build.",
      stages: [
        { label: "Markdown", detail: "fichier .mdx" },
        { label: "Content collection", detail: "schéma validé" },
        { label: "Layout de variante" },
        { label: "Build Astro" },
        { label: "Pagefind", detail: "index de recherche", tone: "accent" },
      ],
      links: [
        { label: "frontmatter + contenu" },
        { label: "entrée typée" },
        { label: "HTML + métadonnées" },
        { label: "pages statiques" },
      ],
    },
    en: {
      kind: "flow",
      title: "How a post travels",
      caption: "Each step receives typed output from the previous one; Pagefind indexes the static pages at the end of the build.",
      stages: [
        { label: "Markdown", detail: ".mdx file" },
        { label: "Content collection", detail: "validated schema" },
        { label: "Variant layout" },
        { label: "Astro build" },
        { label: "Pagefind", detail: "search index", tone: "accent" },
      ],
      links: [
        { label: "frontmatter + body" },
        { label: "typed entry" },
        { label: "HTML + metadata" },
        { label: "static pages" },
      ],
    },
  },
  lifecycle: {
    fr: {
      kind: "flow",
      title: "Cycle de publication",
      caption: "Une relecture peut renvoyer l’article en brouillon. Une fois publié, chaque révision passe par updatedDate.",
      stages: [
        { label: "Brouillon", detail: "draft: true" },
        { label: "Relecture" },
        { label: "Publié", detail: "draft: false", tone: "accent" },
        { label: "Mis à jour", detail: "updatedDate" },
      ],
      links: [
        { label: "contenu terminé", back: "corrections" },
        { label: "publication" },
        { label: "révision", back: "" },
      ],
    },
    en: {
      kind: "flow",
      title: "Publishing cycle",
      caption: "A review can send the post back to draft. Once published, every revision goes through updatedDate.",
      stages: [
        { label: "Draft", detail: "draft: true" },
        { label: "Review" },
        { label: "Published", detail: "draft: false", tone: "accent" },
        { label: "Updated", detail: "updatedDate" },
      ],
      links: [
        { label: "content complete", back: "corrections" },
        { label: "publication" },
        { label: "revision", back: "" },
      ],
    },
  },
  search: {
    fr: {
      kind: "flow",
      title: "Une recherche construite au build",
      caption: "La palette interroge un index statique servi avec le site : aucun serveur de recherche n’est nécessaire.",
      stages: [
        { label: "astro build", code: true },
        { label: "HTML statique", detail: "dist/" },
        { label: "Pagefind" },
        [
          { label: "Index français" },
          { label: "Index anglais" },
        ],
        { label: "Ctrl/Cmd + K", detail: "palette de recherche", tone: "accent" },
      ],
      links: [{}, { label: "après le build" }, { label: "par langue" }, {}],
    },
    en: {
      kind: "flow",
      title: "Search built at build time",
      caption: "The palette queries a static index served with the site: no search server is needed.",
      stages: [
        { label: "astro build", code: true },
        { label: "Static HTML", detail: "dist/" },
        { label: "Pagefind" },
        [
          { label: "French index" },
          { label: "English index" },
        ],
        { label: "Ctrl/Cmd + K", detail: "search palette", tone: "accent" },
      ],
      links: [{}, { label: "after the build" }, { label: "per language" }, {}],
    },
  },
  webmentions: {
    fr: {
      kind: "flow",
      title: "Webmentions au build",
      caption: "webmention.io collecte les réactions qui pointent vers l’URL canonique de l’article ; le build les récupère et les intègre à la page statique.",
      stages: [
        { label: "Site social", detail: "lien vers l’article" },
        { label: "webmention.io", code: true },
        { label: "Build Lisible", tone: "accent" },
        [
          { label: "J’aime" },
          { label: "Republications" },
          { label: "Mentions" },
        ],
      ],
      links: [{ label: "notification" }, { label: "API JF2" }, {}],
    },
    en: {
      kind: "flow",
      title: "Webmentions at build time",
      caption: "webmention.io collects the reactions that point to the post’s canonical URL; the build fetches them and bakes them into the static page.",
      stages: [
        { label: "Social site", detail: "link to the post" },
        { label: "webmention.io", code: true },
        { label: "Lisible build", tone: "accent" },
        [
          { label: "Likes" },
          { label: "Reposts" },
          { label: "Mentions" },
        ],
      ],
      links: [{ label: "notification" }, { label: "JF2 API" }, {}],
    },
  },
  deploy: {
    fr: {
      kind: "flow",
      title: "Du contrôle au déploiement",
      caption: "Le build produit les routes et leur index de recherche, les images OpenGraph et le reste du site dans dist/, qui se déploie tel quel.",
      stages: [
        { label: "Contrôles de contenu" },
        { label: "astro build", code: true, tone: "accent" },
        [
          { label: "Routes FR et EN", detail: "indexées par Pagefind" },
          { label: "Images OpenGraph" },
        ],
        { label: "dist/", code: true },
        { label: "Hébergeur statique", detail: "ou CDN" },
      ],
      links: [{}, {}, {}, { label: "déploiement" }],
    },
    en: {
      kind: "flow",
      title: "From checks to deployment",
      caption: "The build outputs the routes and their search index, the OpenGraph images and the rest of the site into dist/, which deploys as is.",
      stages: [
        { label: "Content checks" },
        { label: "astro build", code: true, tone: "accent" },
        [
          { label: "FR and EN routes", detail: "indexed by Pagefind" },
          { label: "OpenGraph images" },
        ],
        { label: "dist/", code: true },
        { label: "Static host", detail: "or CDN" },
      ],
      links: [{}, {}, {}, { label: "deployment" }],
    },
  },
} satisfies Record<string, Record<Locale, Figure>>;

export type IllustrationId = keyof typeof figures;

export function isIllustrationId(value: string): value is IllustrationId {
  return Object.hasOwn(figures, value);
}

const nodeText = (node: FlowNode) => (node.detail ? `${node.label} (${node.detail})` : node.label);

/** One figure as readable text, for exports where the drawing cannot be rendered. */
export function illustrationText(id: IllustrationId, locale: Locale): string {
  const figure = (figures[id] as Record<Locale, Figure>)[locale];
  const returnPath = (label: string) =>
    locale === "fr" ? (label ? `retour : ${label}` : "retour") : label ? `back: ${label}` : "back";
  let body: string;
  if (figure.kind === "flow") {
    body = figure.stages
      .map((stage, index) => {
        const nodes = (Array.isArray(stage) ? stage : [stage]).map(nodeText).join(" + ");
        const link = figure.links[index];
        if (!link) return nodes;
        const label = link.label ? ` ${link.label}` : "";
        const returns = link.back !== undefined ? ` (${returnPath(link.back)})` : "";
        return `${nodes} →${label}${returns} →`;
      })
      .join(" ")
      .replace(/ → →/g, " →");
  } else {
    const { header, aside, footer } = figure.islands;
    const separator = locale === "fr" ? " ; " : "; ";
    body = `${figure.staticLabel}${separator}${[header, aside, footer].map(([name, directive]) => `${name} (${directive})`).join(", ")}`;
  }
  return `[${figure.title}] ${body}. ${figure.caption}`;
}
