import { useEffect, useState } from "react";
import { loadWallpaper, saveWallpaper } from "../utils/preferences";
import { wallpaperTone } from "../utils/wallpaperTone";
import { findWallpaper, type WallpaperId } from "../utils/wallpapers";

/**
 * Puts the chosen wallpaper behind the whole app and remembers it. It also measures whether the
 * image is light or dark (`data-wallpaper-tone`), so what sits on it switches to ink that reads
 * (see `html[data-wallpaper]` in base.css).
 */
export function useWallpaper() {
  const [wallpaper, setWallpaper] = useState<WallpaperId | null>(loadWallpaper);

  useEffect(() => {
    saveWallpaper(wallpaper);
    const root = document.documentElement;
    const chosen = findWallpaper(wallpaper);
    if (!chosen) {
      delete root.dataset.wallpaper;
      delete root.dataset.wallpaperTone;
      root.style.removeProperty("--wallpaper");
      return;
    }
    let current = true;
    root.dataset.wallpaper = chosen.id;
    root.style.setProperty("--wallpaper", `url("${chosen.src}")`);
    wallpaperTone(chosen.src).then((tone) => {
      if (current) root.dataset.wallpaperTone = tone;
    });
    return () => {
      current = false;
    };
  }, [wallpaper]);

  return [wallpaper, setWallpaper] as const;
}
