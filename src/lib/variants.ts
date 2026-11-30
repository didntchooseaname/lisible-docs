/**
 * The six public variants as the documentation presents them: display order (the docs' own
 * variant first), names and one-line descriptions. Shared by the landing and the previewer.
 */
import type { PublicVariant } from "../../vendor/lisible/shared/variants";
import type { Locale } from "@/i18n/ui";

export type { PublicVariant };

/** Display order: the docs' own variant first, as on the landing. */
export const VARIANTS: Array<{ id: PublicVariant; name: string }> = [
  { id: "organique", name: "Organique" },
  { id: "motion-primitives", name: "Motion Primitives" },
  { id: "cult-ui", name: "Cult UI" },
  { id: "aceternity", name: "Aceternity" },
  { id: "reactbits", name: "ReactBits" },
  { id: "h4x0r", name: "H4X0R" },
];

export const VARIANT_DESCRIPTIONS: Record<Locale, Record<PublicVariant, string>> = {
  fr: {
    organique: "Graphe de connaissances interactif, formes organiques et dock flottant.",
    "motion-primitives": "Minimalisme suisse et micro-interactions typographiques.",
    "cult-ui": "Magazine éditorial, titres en dégradé et contrôles texturés.",
    aceternity: "Spotlight, grille bento et tracing beam.",
    reactbits: "Composants animés denses, navigation en pilules et fond à points.",
    h4x0r: "HUD de terminal immersif et fond interactif.",
  },
  en: {
    organique: "Interactive knowledge graph, organic shapes and a floating dock.",
    "motion-primitives": "Swiss minimalism with typographic micro-interactions.",
    "cult-ui": "Editorial magazine, gradient headings and textured controls.",
    aceternity: "Spotlight, bento grid and tracing beam.",
    reactbits: "Dense animated components, pill navigation and a dotted background.",
    h4x0r: "Immersive terminal HUD with an interactive background.",
  },
};
