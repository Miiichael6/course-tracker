import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../../api";
import { t, tn } from "../../i18n";
import Icon from "../Icon";
import { subtitlePlainText, transcriptParagraphs } from "../../utils/transcript";

type Status = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; text: string };

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The paragraph with every match of `pattern` wrapped in <mark>. */
function highlight(paragraph: string, pattern: RegExp | null): ReactNode {
  if (!pattern) return paragraph;
  return paragraph.split(pattern).map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part));
}

/** The lecture's transcript as readable paragraphs, searchable and copyable. */
export default function TranscriptTab({ path }: { path: string }) {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setStatus({ kind: "loading" });
    api
      .readTextFile(path)
      .then((text) => active && setStatus({ kind: "ready", text }))
      .catch((e) => active && setStatus({ kind: "error", message: String(e) }));
    return () => {
      active = false;
    };
  }, [path]);

  // A subtitle file used as transcript reads without its numbers and timings.
  const text = useMemo(() => (status.kind === "ready" ? subtitlePlainText(status.text) : ""), [status]);
  const paragraphs = useMemo(() => transcriptParagraphs(text), [text]);
  const words = useMemo(() => text.split(/\s+/).filter(Boolean).length, [text]);
  const needle = query.trim();
  const pattern = needle ? new RegExp(`(${escapeRegExp(needle)})`, "gi") : null;
  const matches = pattern ? (text.match(pattern)?.length ?? 0) : 0;

  if (status.kind === "loading") return <p className="tab-empty muted">{t("Cargando transcripción…")}</p>;
  if (status.kind === "error") return <p className="tab-empty">{status.message}</p>;
  if (paragraphs.length === 0) return <p className="tab-empty muted">{t("La transcripción está vacía.")}</p>;

  const copy = () =>
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });

  return (
    <div className="transcript-tab">
      <div className="transcript-tab__toolbar">
        <label className="transcript-tab__search">
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder={t("Buscar en la transcripción")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {needle && <span className="muted">{tn("{n} resultados", matches)}</span>}
        </label>
        <span className="transcript-tab__meta muted">
          {tn("{n} palabras", words)} · {tn("{n} min de lectura", Math.max(1, Math.round(words / 200)))}
        </span>
        <button className="button button--ghost button--small" onClick={copy}>
          <Icon name={copied ? "check" : "file"} size={16} />
          {copied ? t("Copiada") : t("Copiar")}
        </button>
      </div>
      <div className="transcript-tab__text">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{highlight(paragraph, pattern)}</p>
        ))}
      </div>
    </div>
  );
}
