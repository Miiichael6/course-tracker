import { marked } from "marked";

const MARKDOWN_EXTENSIONS = ["md", "markdown"];

const DOCUMENT_STYLE = `
  body { max-width: 820px; margin: 0 auto; padding: 32px 40px 64px; color: #1c1d1f;
    font: 16px/1.6 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; }
  h1, h2, h3 { line-height: 1.25; }
  img { max-width: 100%; }
  a { color: #1d4ed8; }
  pre, code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 14px; }
  pre { padding: 14px 16px; overflow: auto; border-radius: 8px; background: #f2f3f5; }
  pre.plain { padding: 0; background: none; white-space: pre-wrap; }
  table { border-collapse: collapse; }
  th, td { padding: 6px 10px; border: 1px solid #d1d7dc; }
  blockquote { margin: 0; padding-left: 16px; border-left: 4px solid #d1d7dc; color: #6a6f73; }
`;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function isMarkdown(ext: string): boolean {
  return MARKDOWN_EXTENSIONS.includes(ext.toLowerCase());
}

/**
 * Standalone html page for a text or markdown lecture. `baseHref` points at the lecture's
 * folder so relative images in markdown load.
 */
export function buildTextDocument(text: string, ext: string, baseHref: string): string {
  const body = isMarkdown(ext)
    ? (marked.parse(text, { async: false }) as string)
    : `<pre class="plain">${escapeHtml(text)}</pre>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="${baseHref}" target="_blank"><style>${DOCUMENT_STYLE}</style></head><body>${body}</body></html>`;
}
