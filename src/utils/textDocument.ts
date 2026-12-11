import { marked } from "marked";
import { escapeHtml, linkifyText, readableUrl, soleUrl } from "./linkify";
import { findReadingFont, type ReadingFontId, type TextTheme } from "./readingStyle";

const MARKDOWN_EXTENSIONS = ["md", "markdown"];

/** What the page looks like: the reader's choices, with the background image already as a url. */
export interface PageLook {
  theme: TextTheme;
  font: ReadingFontId;
  backgroundUrl: string | null;
}

/**
 * Same palette as the app (tokens.css), in the theme the reader picked (`data-theme` on <html>).
 * The image theme reads on a translucent dark panel so any picture keeps the text legible.
 */
const DOCUMENT_STYLE = `
  :root { color-scheme: light;
    --bg: #ffffff; --surface: #ffffff; --surface-alt: #f2f3f5; --text: #1c1d1f; --muted: #6a6f73;
    --border: #d1d7dc; --link: #1d4ed8; --shadow: 0 1px 2px rgb(0 0 0 / 0.06), 0 4px 14px rgb(0 0 0 / 0.08);
    --shadow-hover: 0 2px 4px rgb(0 0 0 / 0.08), 0 10px 28px rgb(0 0 0 / 0.14); }
  :root[data-theme="dark"], :root[data-theme="image"] { color-scheme: dark;
    --bg: #121315; --surface: #1b1c1f; --surface-alt: #25272b; --text: #e8eaed; --muted: #9aa0a6;
    --border: #3a3d42; --link: #7aa3f3; --shadow: 0 1px 2px rgb(0 0 0 / 0.4), 0 4px 14px rgb(0 0 0 / 0.35);
    --shadow-hover: 0 2px 4px rgb(0 0 0 / 0.45), 0 10px 28px rgb(0 0 0 / 0.5); }
  html { background: var(--bg); }
  :root[data-theme="image"] { background: #121315 var(--reading-background) center / cover fixed no-repeat; }
  body { max-width: 820px; margin: 0 auto; padding: 32px 40px 64px; color: var(--text);
    font: 16px/1.6 var(--reading-font); animation: page-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  :root[data-theme="image"] body { box-sizing: border-box; max-width: min(900px, calc(100% - 48px));
    margin: 68px auto 24px; border-radius: 16px; background: rgb(18 19 21 / 0.78);
    backdrop-filter: blur(10px); box-shadow: 0 10px 40px rgb(0 0 0 / 0.45); }
  @keyframes page-in { from { opacity: 0; transform: translateY(6px); } }
  @media (prefers-reduced-motion: reduce) { body { animation: none; } }
  h1, h2, h3 { line-height: 1.25; }
  img { max-width: 100%; }
  a { color: var(--link); text-underline-offset: 2px; word-break: break-word; }
  pre, code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 14px; }
  pre { padding: 14px 16px; overflow: auto; border-radius: 8px; background: var(--surface-alt); }
  pre.plain { padding: 0; background: none; white-space: pre-wrap; font: inherit; }
  table { border-collapse: collapse; }
  th, td { padding: 6px 10px; border: 1px solid var(--border); }
  blockquote { margin: 0; padding-left: 16px; border-left: 4px solid var(--border); color: var(--muted); }
  .link-card { display: flex; flex-direction: column; gap: 6px; margin: 48px auto 0; max-width: 640px; padding: 24px 28px;
    border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: inherit; text-decoration: none;
    box-shadow: var(--shadow); transition: border-color 120ms, box-shadow 200ms, transform 200ms; }
  .link-card:hover { border-color: var(--link); transform: translateY(-2px); box-shadow: var(--shadow-hover); }
  .link-card__label { color: var(--muted); font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
  .link-card__host { font-size: 22px; font-weight: 700; }
  .link-card__path { color: var(--muted); font-size: 14px; word-break: break-word; }
  .link-card__action { align-self: flex-start; margin-top: 12px; padding: 7px 14px; border-radius: 8px;
    background: #1d4ed8; color: #fff; font-size: 14px; font-weight: 600; }
`;

export function isMarkdown(ext: string): boolean {
  return MARKDOWN_EXTENSIONS.includes(ext.toLowerCase());
}

/** A card that opens the link, for a text file holding nothing but one url. */
function linkCard(url: URL): string {
  const { host, path } = readableUrl(url);
  return `<a class="link-card" href="${escapeHtml(url.href)}">
    <span class="link-card__label">Enlace externo</span>
    <span class="link-card__host">${escapeHtml(host)}</span>
    ${path ? `<span class="link-card__path">${escapeHtml(path)}</span>` : ""}
    <span class="link-card__action">Abrir en el navegador</span>
  </a>`;
}

function plainTextBody(text: string): string {
  const url = soleUrl(text);
  return url ? linkCard(url) : `<pre class="plain">${linkifyText(text)}</pre>`;
}

/**
 * Standalone html page for a text or markdown lecture. `baseHref` points at the lecture's
 * folder so relative images in markdown load.
 */
export function buildTextDocument(text: string, ext: string, baseHref: string, look: PageLook): string {
  const body = isMarkdown(ext)
    ? (marked.parse(text, { async: false }) as string)
    : plainTextBody(text);
  const theme = look.theme === "image" && !look.backgroundUrl ? "dark" : look.theme;
  const variables = `--reading-font: ${findReadingFont(look.font).stack};${
    look.backgroundUrl ? ` --reading-background: url("${look.backgroundUrl}");` : ""
  }`;
  return `<!doctype html><html lang="es" data-theme="${theme}" style="${escapeHtml(variables)}"><head><meta charset="utf-8"><base href="${baseHref}" target="_blank"><style>${DOCUMENT_STYLE}</style></head><body>${body}</body></html>`;
}
