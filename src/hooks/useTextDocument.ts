import { useEffect, useState } from "react";
import { api, fileUrl } from "../api";
import { buildTextDocument } from "../utils/textDocument";

function folderOf(path: string): string {
  return path.replace(/[\/][^\/]*$/, "/");
}

/** Reads a text file from disk and renders it as a standalone page for a sandboxed iframe. */
export function useTextDocument(path: string, ext: string) {
  const [page, setPage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPage(null);
    setError(null);
    api
      .readTextFile(path)
      .then((text) => active && setPage(buildTextDocument(text, ext, fileUrl(folderOf(path)))))
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [path, ext]);

  return { page, error };
}
