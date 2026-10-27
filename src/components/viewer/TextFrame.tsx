interface Props {
  page: string | null;
  error: string | null;
  title: string;
}

/**
 * A rendered text page in a sandboxed iframe (no scripts), so html inside a course's
 * files can't reach the app.
 */
export default function TextFrame({ page, error, title }: Props) {
  if (error) return <p className="viewer-message">{error}</p>;
  if (page === null) return <p className="viewer-message muted">Cargando…</p>;
  return <iframe className="frame-viewer" srcDoc={page} sandbox="allow-popups" title={title} />;
}
