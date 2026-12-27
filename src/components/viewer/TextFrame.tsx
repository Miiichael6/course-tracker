import { t } from "../../i18n";

interface Props {
  page: string | null;
  error: string | null;
  title: string;
  /** Let the page run its own scripts (html lectures with tabs, toggles…). */
  scripts?: boolean;
}

/**
 * A rendered page in a sandboxed iframe. Without allow-same-origin it gets an opaque
 * origin, so even when its scripts run, html inside a course's files can't reach the app.
 */
export default function TextFrame({ page, error, title, scripts = false }: Props) {
  if (error) return <p className="viewer-message">{error}</p>;
  if (page === null) return <p className="viewer-message muted">{t("Cargando…")}</p>;
  const sandbox = scripts ? "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" : "allow-popups";
  return <iframe className="frame-viewer" srcDoc={page} sandbox={sandbox} title={title} />;
}
