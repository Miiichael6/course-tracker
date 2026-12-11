/** Wallpapers the user can put behind the whole app (SVGs in public/wallpapers). */
export const WALLPAPERS = [
  { id: "mist", label: "Bruma", src: "/wallpapers/mist.svg" },
  { id: "dusk", label: "Atardecer", src: "/wallpapers/dusk.svg" },
  { id: "ocean", label: "Océano", src: "/wallpapers/ocean.svg" },
  { id: "dunes", label: "Dunas", src: "/wallpapers/dunes.svg" },
  { id: "night", label: "Noche", src: "/wallpapers/night.svg" },
] as const;

export type Wallpaper = (typeof WALLPAPERS)[number];
export type WallpaperId = Wallpaper["id"];

/** The wallpaper with that id, or null (no wallpaper) for an unknown or missing one. */
export function findWallpaper(id: string | null): Wallpaper | null {
  return WALLPAPERS.find((wallpaper) => wallpaper.id === id) ?? null;
}
