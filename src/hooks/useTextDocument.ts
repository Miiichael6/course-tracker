import { useEffect, useMemo, useState } from "react";
import { api, fileUrl } from "../api";
import { buildHtmlDocument } from "../utils/htmlDocument";
import { READING_FONTS, type ReadingStyle } from "../utils/readingStyle";
import { buildTextDocument, type PageLook } from "../utils/textDocument";

const DEFAULT_STYLE: ReadingStyle = { theme: "light", font: READING_FONTS[0].id, background: null };

function folderOf(path: string): string {
  return path.replace(/[\/][^\/]*$/, "/");
}

/**
 * Reads a text file from disk and renders it as a standalone page for a sandboxed iframe.
 * `mode: "html"` keeps the markup (an html lecture) instead of showing it as source; `style`
 * only applies to text, and changing it rebuilds the page without reading the file again.
 */
export function useTextDocument(path: string, ext: string, mode: "text" | "html" = "text", style: ReadingStyle = DEFAULT_STYLE) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setText(null);
    setError(null);
    api
      .readTextFile(path)
      .then((content) => active && setText(content))
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [path]);

  const page = useMemo(() => {
    if (text === null) return null;
    const base = fileUrl(folderOf(path));
    if (mode === "html") return buildHtmlDocument(text, base);
    const backgroundUrl = style.background && fileUrl(style.background);
    const look: PageLook = { theme: style.theme, font: style.font, backgroundUrl };
    return buildTextDocument(text, ext, base, look);
  }, [text, path, ext, mode, style]);

  return { page, error };
}
