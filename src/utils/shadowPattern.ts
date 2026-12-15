import { findAccent, type AccentId } from "./accentPalette";

/** Shadows the user can choose for cards, panels and dialogs. The first one is the default. */
export const SHADOW_STYLES = [
  { id: "mixed", label: "Mixta", title: "Puntos en lo pequeño y rayas en los paneles grandes" },
  { id: "dots", label: "Puntos", title: "Puntos en todas las sombras" },
  { id: "bars", label: "Rayas", title: "Rayas diagonales en todas las sombras" },
  { id: "grid", label: "Rejilla", title: "Líneas cruzadas en todas las sombras" },
  { id: "plain", label: "Plana", title: "Color plano, sin trama" },
  { id: "none", label: "Ninguna", title: "Sin sombras" },
] as const;

export type ShadowStyle = (typeof SHADOW_STYLES)[number]["id"];

/** The shadow style with that id, or the default for an unknown or missing one. */
export function findShadowStyle(id: string | null): ShadowStyle {
  return SHADOW_STYLES.find((style) => style.id === id)?.id ?? SHADOW_STYLES[0].id;
}

/** How far each shadow goes out, in px: `--hatch-size` in hatch.css has to match. */
const SMALL_OFFSET = 6;
const BIG_OFFSET = 8;

const PAGE = { light: "#f4f4f4", dark: "#0a0a0a" };
/** How much of the accent tints the page color behind the texture. */
const TINT = 0.18;

/** Tile of each texture: its size in px, its drawing in the color `ink` and its rotation. */
const TEXTURES = {
  dots: { tile: 3, rotate: 0, draw: (ink: string) => `<circle cx='1.5' cy='1.5' r='.8' fill='${ink}'/>` },
  bars: { tile: 3.5, rotate: 45, draw: (ink: string) => `<path d='M0 0V3.5' stroke='${ink}' stroke-width='2.6'/>` },
  grid: { tile: 4, rotate: 45, draw: (ink: string) => `<path d='M0 0V4M0 0H4' stroke='${ink}' stroke-width='1.6'/>` },
};

/** Mix of two `#rrggbb` colors, with `amount` (0 to 1) of the first one. */
function mix(color: string, base: string, amount: number): string {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) => Math.round(channel(color, at) * amount + channel(base, at) * (1 - amount)));
  return `rgb(${mixed.join(" ")})`;
}

/** Border image of a block cast `offset` px down and to the left (see hatch.css). */
function blockImage(offset: number, fill: string, texture?: keyof typeof TEXTURES, ink = ""): string {
  let pattern = "";
  let textured = "";
  if (texture) {
    const { tile, rotate, draw } = TEXTURES[texture];
    pattern = `<defs><pattern id='p' width='${tile}' height='${tile}' patternUnits='userSpaceOnUse' patternTransform='rotate(${rotate})'>${draw(ink)}</pattern></defs>`;
    textured = "<rect width='100%' height='100%' fill='url(#p)'/>";
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg'>${pattern}<g transform='translate(-${offset} ${offset})'><rect width='100%' height='100%' fill='${fill}'/>${textured}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * CSS custom properties of the chosen shadow, in the tones of the accent: the flat one takes the accent
 * itself, and a texture draws its readable tone on the page color tinted with it. They are images made
 * here because an image can't read the CSS variables of the page.
 */
export function shadowVariables(style: ShadowStyle, accentId: AccentId, dark: boolean) {
  if (style === "none") return { "--hatch-small": "none", "--hatch-big": "none" };

  const accent = findAccent(accentId);
  const tones = dark ? accent.dark : accent.light;
  if (style === "plain") {
    return {
      "--hatch-small": blockImage(SMALL_OFFSET, tones.accent),
      "--hatch-big": blockImage(BIG_OFFSET, tones.accent),
    };
  }

  const ink = "ink" in tones ? tones.ink : tones.accent;
  const fill = mix(tones.accent, dark ? PAGE.dark : PAGE.light, TINT);
  return {
    "--hatch-small": blockImage(SMALL_OFFSET, fill, style === "mixed" ? "dots" : style, ink),
    "--hatch-big": blockImage(BIG_OFFSET, fill, style === "mixed" ? "bars" : style, ink),
  };
}
