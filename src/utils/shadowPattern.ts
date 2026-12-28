import { t } from "../i18n";
import { findAccent, type AccentId } from "./accentPalette";

/** Shadows the user can choose for the library's course cards and "continue" panel. The first one is the default. */
export const SHADOW_STYLES = [
  { id: "mixed", label: () => t("Mixta"), title: () => t("Puntos en lo pequeño y rayas en los paneles grandes") },
  { id: "dots", label: () => t("Puntos"), title: () => t("Puntos en todas las sombras") },
  { id: "bars", label: () => t("Rayas"), title: () => t("Rayas diagonales en todas las sombras") },
  { id: "grid", label: () => t("Rejilla"), title: () => t("Líneas cruzadas en todas las sombras") },
  { id: "plain", label: () => t("Plana"), title: () => t("Color plano, sin trama") },
  { id: "none", label: () => t("Ninguna"), title: () => t("Sin sombras") },
] as const;

export type ShadowStyle = (typeof SHADOW_STYLES)[number]["id"];

/** The shadow style with that id, or the default for an unknown or missing one. */
export function findShadowStyle(id: string | null): ShadowStyle {
  return SHADOW_STYLES.find((style) => style.id === id)?.id ?? SHADOW_STYLES[0].id;
}

/** How far each shadow goes out, in px: `--hatch-size` in hatch.css has to match. */
const SMALL_OFFSET = 6;
const BIG_OFFSET = 8;

/** Corners of the boxes that cast each shadow, in px: `--radius-card` and `--radius-panel` in tokens.css. */
const BOX_RADII = { small: 14, big: 18 };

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

/**
 * Border image of a block cast `offset` px down and to the left by a box with corners of `radius` px
 * (see hatch.css). The image covers the box and its shadow, and is painted over the box's background: the
 * box's own shape is cut out of it, half a pixel in so that no light shows along the edge.
 */
function blockImage(offset: number, radius: number, fill: string, texture?: keyof typeof TEXTURES, ink = ""): string {
  const side = `calc(100% - ${offset}px)`;
  const hole = `calc(100% - ${offset + 1}px)`;
  const block = (paint: string) =>
    `<rect y='${offset}' rx='${radius}' style='width:${side};height:${side}' fill='${paint}'/>`;
  let pattern = "";
  let textured = "";
  if (texture) {
    const { tile, rotate, draw } = TEXTURES[texture];
    pattern = `<pattern id='p' width='${tile}' height='${tile}' patternUnits='userSpaceOnUse' patternTransform='rotate(${rotate})'>${draw(ink)}</pattern>`;
    textured = block("url(#p)");
  }
  const mask = `<mask id='m'><rect width='100%' height='100%' fill='#fff'/><rect x='${offset + 0.5}' y='.5' rx='${radius - 0.5}' style='width:${hole};height:${hole}' fill='#000'/></mask>`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg'><defs>${pattern}${mask}</defs><g mask='url(#m)'>${block(fill)}${textured}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * CSS custom properties of the chosen shadow, in the tones of the accent: the flat one takes the accent
 * itself, and a texture draws its readable tone on the page color tinted with it. They are images made
 * here because an image can't read the CSS variables of the page. `radii` is for boxes with other corners
 * than the interface's cards and panels.
 */
export function shadowVariables(style: ShadowStyle, accentId: AccentId, dark: boolean, radii = BOX_RADII) {
  if (style === "none") return { "--hatch-small": "none", "--hatch-big": "none" };

  const accent = findAccent(accentId);
  const tones = dark ? accent.dark : accent.light;
  if (style === "plain") {
    return {
      "--hatch-small": blockImage(SMALL_OFFSET, radii.small, tones.accent),
      "--hatch-big": blockImage(BIG_OFFSET, radii.big, tones.accent),
    };
  }

  // On a dark page the accent itself reads well as a texture; its lighter ink is for text.
  const ink = !dark && "ink" in tones ? tones.ink : tones.accent;
  const fill = mix(tones.accent, dark ? PAGE.dark : PAGE.light, TINT);
  return {
    "--hatch-small": blockImage(SMALL_OFFSET, radii.small, fill, style === "mixed" ? "dots" : style, ink),
    "--hatch-big": blockImage(BIG_OFFSET, radii.big, fill, style === "mixed" ? "bars" : style, ink),
  };
}
