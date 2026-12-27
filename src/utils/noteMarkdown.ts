import { Marked } from "marked";
import { escapeHtml } from "./linkify";
import { ICON_PATHS, type IconName } from "../components/Icon";
import { t } from "../i18n";
import { highlightCode } from "./codeHighlight";
import { TIMESTAMP_SOURCE, toSeconds } from "./timestamps";

const TIMESTAMP_AT_START = new RegExp(`^${TIMESTAMP_SOURCE}`);

const SAFE_LINK = /^(https?:|mailto:)/i;

/** Same drawing as <Icon>, as a string for the rendered html. */
export function iconSvg(name: IconName, size: number): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
}

/**
 * Markdown for notes, rendered inside the app itself: raw html is shown as text (no scripts or
 * handlers reach the page) and only http(s)/mailto links survive, opening in the system browser
 * (target="_blank" is caught by the main window's new-window handler). Code blocks get syntax
 * colors and, where asked, a copy button (NoteEditor handles its click).
 */
function createRenderer(interactive: boolean) {
  return new Marked({
    gfm: true,
    breaks: true,
    async: false,
    extensions: [
      {
        // "[07:40]": a chip that jumps the video there (NoteEditor handles the click).
        name: "timestamp",
        level: "inline",
        start: (src: string) => src.match(new RegExp(TIMESTAMP_SOURCE))?.index,
        tokenizer(src: string) {
          const match = TIMESTAMP_AT_START.exec(src);
          if (!match) return undefined;
          return { type: "timestamp", raw: match[0], seconds: toSeconds(match[1], match[2], match[3]), label: match[0].slice(1, -1) };
        },
        renderer(token) {
          const label = escapeHtml(token.label);
          const title = t("Ir a {time}", { time: label });
          const icon = iconSvg("clock", 11);
          return interactive
            ? `<button type="button" class="note-time" data-seek="${token.seconds}" title="${escapeHtml(title)}">${icon}${label}</button>`
            : `<span class="note-time">${icon}${label}</span>`;
        },
      },
    ],
    renderer: {
      html({ text }) {
        return escapeHtml(text);
      },
      link({ href, title, tokens }) {
        const label = this.parser.parseInline(tokens);
        if (!SAFE_LINK.test(href)) return label;
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${escapeHtml(href)}"${titleAttr} target="_blank" rel="noreferrer">${label}</a>`;
      },
      image({ href, text }) {
        // Notes have no folder for relative images; show web images only.
        if (!/^https?:/i.test(href)) return escapeHtml(text);
        return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}">`;
      },
      code({ text, lang }) {
        const { html, language } = highlightCode(text, lang);
        const copyLabel = escapeHtml(t("Copiar código"));
        const bar = interactive
          ? `<div class="note-code__bar"><span class="note-code__lang">${iconSvg("code", 12)}${escapeHtml(language)}</span>` +
            `<button type="button" class="note-code__copy" data-copy-code aria-label="${copyLabel}" title="${copyLabel}">` +
            `${iconSvg("copy", 14)}</button></div>`
          : "";
        return `<div class="note-code">${bar}<pre><code class="hljs">${html}</code></pre></div>`;
      },
    },
  });
}

const withCopy = createRenderer(true);
const plain = createRenderer(false);

/** `interactive: false` (no copy buttons, marks as plain chips) where the markdown sits inside a button: the note cards. */
export function renderNoteMarkdown(text: string, { interactive = true } = {}): string {
  return (interactive ? withCopy : plain).parse(text) as string;
}
