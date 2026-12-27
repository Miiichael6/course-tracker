import { t } from "../i18n";

/** Wallpapers the user can put behind the whole app (SVGs in public/wallpapers). */
export const WALLPAPERS = [
  { id: "mist", label: () => t("Bruma"), src: "/wallpapers/mist.svg" },
  { id: "dusk", label: () => t("Atardecer"), src: "/wallpapers/dusk.svg" },
  { id: "ocean", label: () => t("Océano"), src: "/wallpapers/ocean.svg" },
  { id: "dunes", label: () => t("Dunas"), src: "/wallpapers/dunes.svg" },
  { id: "night", label: () => t("Noche"), src: "/wallpapers/night.svg" },
] as const;

export type Wallpaper = (typeof WALLPAPERS)[number];
export type WallpaperId = Wallpaper["id"];

/** The wallpaper with that id, or null (no wallpaper) for an unknown or missing one. */
export function findWallpaper(id: string | null): Wallpaper | null {
  return WALLPAPERS.find((wallpaper) => wallpaper.id === id) ?? null;
}
