import { useEffect, useState } from "react";
import { api, fileUrl } from "../api";
import { buildHtmlDocument } from "../utils/htmlDocument";
import { buildTextDocument } from "../utils/textDocument";

function folderOf(path: string): string {
  return path.replace(/[\/][^\/]*$/, "/");
}

/**
 * Reads a text file from disk and renders it as a standalone page for a sandboxed iframe.
 * `mode: "html"` keeps the markup (an html lecture) instead of showing it as source.
 */
export function useTextDocument(path: string, ext: string, mode: "text" | "html" = "text") {
  const [page, setPage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPage(null);
    setError(null);
    api
      .readTextFile(path)
      .then((text) => {
        if (!active) return;
        const base = fileUrl(folderOf(path));
        setPage(mode === "html" ? buildHtmlDocument(text, base) : buildTextDocument(text, ext, base));
      })
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [path, ext, mode]);

  return { page, error };
}
