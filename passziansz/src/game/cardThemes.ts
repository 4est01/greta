export const CARD_THEMES = [
  {
    id: "chronos",
    name: "Műhelyi klasszikus",
    descriptor: "Patinás olajzöld · kalapált réz",
    description: "Pergamenlap, fogaskerekes Chronos-címer és vésett rézszegély.",
    backLabel: "CHRONOS",
    swatches: ["#153d3f", "#bd9451", "#eadcba", "#9e3c32"],
  },
  {
    id: "aether",
    name: "Aether Express",
    descriptor: "Éjkék zománc · borostyánarany",
    description: "Léghajós metszet, iránytűvonalak és mélykék zománc.",
    backLabel: "AETHER",
    swatches: ["#142b3c", "#d0a560", "#e9e0ca", "#a34b42"],
  },
  {
    id: "nocturne",
    name: "Ködös London",
    descriptor: "Koromfekete · oxblood · réz",
    description: "Nyomásmérő, kéménygőz és füstös, bordó-fekete tónusok.",
    backLabel: "NOCTURNE",
    swatches: ["#21191b", "#ba8051", "#e4d2bd", "#8e3435"],
  },
  {
    id: "herbal",
    name: "Alkimista herbárium",
    descriptor: "Erdőzöld · lenpapír · rézvörös",
    description: "Alkimista lombik, préselt növénymotívumok és mélyzöld hátlap.",
    backLabel: "BOTANICA",
    swatches: ["#173a30", "#c19255", "#ece4c9", "#a34232"],
  },
  {
    id: "astral",
    name: "Éjféli asztrolábium",
    descriptor: "Indigó · csillagfény · rózsaarany",
    description: "Égitestek, asztrolábium-körök és indigó zománc rózsarézzel.",
    backLabel: "ASTRAL",
    swatches: ["#222144", "#cf9876", "#eee4d3", "#a54662"],
  },
] as const;

export type CardThemeId = (typeof CARD_THEMES)[number]["id"];
export const DEFAULT_CARD_THEME: CardThemeId = "chronos";

export function isCardThemeId(value: unknown): value is CardThemeId {
  return CARD_THEMES.some((theme) => theme.id === value);
}
