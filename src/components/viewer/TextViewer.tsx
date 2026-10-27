import { useEffect, useState } from "react";
import { api, fileUrl } from "../../api";
import type { Lecture } from "../../types";
import { buildTextDocument } from "../../utils/textDocument";

function folderOf(path: string): string {
  return path.replace(/[\\/][^\\/]*$/, "/");
}

/**
 * Txt and markdown lectures. The rendered page goes in a sandboxed iframe (no scripts),
 * so html inside a course's markdown can't reach the app.
 */
export default function TextViewer({ lecture }: { lecture: Lecture }) {
  const [page, setPage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPage(null);
    setError(null);
    api
      .readTextFile(lecture.path)
      .then((text) => active && setPage(buildTextDocument(text, lecture.ext, fileUrl(folderOf(lecture.path)))))
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [lecture.path, lecture.ext]);

  if (error) return <p className="viewer-message">{error}</p>;
  if (page === null) return <p className="viewer-message muted">Cargando…</p>;
  return <iframe className="frame-viewer" srcDoc={page} sandbox="allow-popups" title={lecture.title} />;
}
