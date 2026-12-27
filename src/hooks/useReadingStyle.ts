import { open } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { api } from "../api";
import { t } from "../i18n";
import { PICKABLE_IMAGE_EXTENSIONS } from "../utils/fileKinds";
import {
  loadReadingBackground,
  loadReadingFont,
  loadTextTheme,
  saveReadingBackground,
  saveReadingFont,
  saveTextTheme,
} from "../utils/preferences";
import type { ReadingFontId, ReadingStyle, TextTheme } from "../utils/readingStyle";

function systemTheme(): TextTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function initialStyle(): ReadingStyle {
  const background = loadReadingBackground();
  const theme = loadTextTheme() ?? systemTheme();
  // A stored image theme without its image falls back to the system's.
  return { theme: theme === "image" && !background ? systemTheme() : theme, font: loadReadingFont(), background };
}

/**
 * Theme, font and background image of text lectures, remembered. The theme follows the system
 * until the reader picks one.
 */
export function useReadingStyle() {
  const [style, setStyle] = useState<ReadingStyle>(initialStyle);
  const [error, setError] = useState<string | null>(null);

  const setTheme = (theme: TextTheme) => {
    setStyle((current) => ({ ...current, theme }));
    saveTextTheme(theme);
  };

  const setFont = (font: ReadingFontId) => {
    setStyle((current) => ({ ...current, font }));
    saveReadingFont(font);
  };

  /** Asks for an image, copies it into the app and shows it behind the text. */
  const pickBackground = async () => {
    const source = await open({
      title: t("Imagen de fondo para las clases de texto"),
      filters: [{ name: t("Imágenes"), extensions: PICKABLE_IMAGE_EXTENSIONS }],
    });
    if (typeof source !== "string") return;
    try {
      const background = await api.setReadingBackground(source);
      setStyle((current) => ({ ...current, theme: "image", background }));
      saveReadingBackground(background);
      saveTextTheme("image");
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  };

  return { style, error, setTheme, setFont, pickBackground };
}
