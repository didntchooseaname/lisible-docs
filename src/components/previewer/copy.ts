import type { PreviewViewport } from "../../../vendor/lisible/shared/preview/protocol";
import type { PublicVariant } from "../../../vendor/lisible/shared/variants";
import { VARIANTS, VARIANT_DESCRIPTIONS } from "@/lib/variants";

export { VARIANTS };

export type PreviewerLocale = "fr" | "en";
export type PageKey = "home" | "blog" | "post" | "tags" | "archives" | "about";

export const PAGE_ORDER: PageKey[] = ["home", "blog", "post", "tags", "archives", "about"];
export const VIEWPORTS: PreviewViewport[] = ["responsive", "desktop", "tablet", "mobile"];


/** Curated accents; any other colour stays available through the custom picker. */
export const ACCENTS = [
  { hex: "#22c55e", fr: "Vert", en: "Green" },
  { hex: "#14b8a6", fr: "Bleu canard", en: "Teal" },
  { hex: "#3b82f6", fr: "Bleu", en: "Blue" },
  { hex: "#8b5cf6", fr: "Violet", en: "Violet" },
  { hex: "#ec4899", fr: "Rose", en: "Pink" },
  { hex: "#ef4444", fr: "Rouge", en: "Red" },
  { hex: "#f97316", fr: "Orange", en: "Orange" },
  { hex: "#eab308", fr: "Jaune", en: "Yellow" },
] as const;


export function previewerCopy(locale: PreviewerLocale) {
  const fr = locale === "fr";
  return {
    back: "Documentation",
    title: "Previewer",
    languages: fr ? "Langue du previewer et du blog" : "Previewer and blog language",
    github: fr ? "Lisible sur GitHub" : "Lisible on GitHub",
    source: fr ? "Commit source des aperçus" : "Source commit of the previews",
    share: fr ? "Partager" : "Share",
    shareHint: fr ? "Copier le lien de cette configuration" : "Copy the link to this setup",
    copied: fr ? "Lien copié" : "Link copied",
    copyFailed: fr ? "Copie impossible : utilisez l’adresse de la page." : "Copy failed: use the page address.",
    explore: fr ? "Explorer" : "Explore",
    variant: fr ? "Variante" : "Variant",
    page: "Page",
    otherPage: fr ? "Autre page" : "Other page",
    viewport: fr ? "Largeur du rendu" : "Preview width",
    viewports: {
      responsive: fr ? "Ajustée à l’écran" : "Fit to screen",
      desktop: fr ? "Bureau" : "Desktop",
      tablet: fr ? "Tablette" : "Tablet",
      mobile: "Mobile",
    } satisfies Record<PreviewViewport, string>,
    pages: fr
      ? { home: "Accueil", blog: "Blog", post: "Article", tags: "Tags", archives: "Archives", about: "À propos" }
      : { home: "Home", blog: "Blog", post: "Article", tags: "Tags", archives: "Archives", about: "About" },
    settings: fr ? "Réglages" : "Settings",
    openSettings: fr ? "Ouvrir les réglages" : "Open settings",
    closeSettings: fr ? "Fermer les réglages" : "Close settings",
    groups: {
      appearance: fr ? "Apparence" : "Appearance",
      identity: fr ? "Identité" : "Identity",
      content: fr ? "Contenu" : "Content",
    },
    fields: {
      theme: fr ? "Thème" : "Theme",
      accent: fr ? "Couleur d’accent" : "Accent color",
      customAccent: fr ? "Couleur personnalisée" : "Custom color",
      density: fr ? "Densité" : "Density",
      motion: fr ? "Animations" : "Motion",
      siteTitle: fr ? "Titre du site" : "Site title",
      author: fr ? "Auteur" : "Author",
      coverPosition: fr ? "Bannière d’article" : "Article banner",
      covers: fr ? "Afficher les couvertures" : "Show covers",
      featured: fr ? "Afficher la sélection" : "Show featured posts",
      related: fr ? "Afficher les articles liés" : "Show related posts",
    },
    values: {
      system: fr ? "Système" : "System",
      light: fr ? "Clair" : "Light",
      dark: fr ? "Sombre" : "Dark",
      comfortable: fr ? "Confortable" : "Comfortable",
      compact: fr ? "Compacte" : "Compact",
      up: fr ? "Au-dessus" : "Above",
      down: fr ? "En dessous" : "Below",
      full: fr ? "Complètes" : "Full",
      reduced: fr ? "Réduites" : "Reduced",
    },
    reset: fr ? "Réinitialiser" : "Reset",
    loading: fr ? "Chargement du rendu…" : "Loading the preview…",
    error: fr
      ? "Le rendu n’a pas répondu. La variante précédente reste affichée."
      : "The preview did not respond. The previous variant stays on screen.",
    manifestError: fr ? "Les aperçus sont indisponibles pour le moment." : "The previews are unavailable right now.",
    retry: fr ? "Réessayer" : "Retry",
    descriptions: VARIANT_DESCRIPTIONS[locale],
  };
}

export type PreviewerCopy = ReturnType<typeof previewerCopy>;
