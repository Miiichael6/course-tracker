import { highlightCode } from "./codeHighlight";
import { escapeHtml } from "./linkify";
import { TIMESTAMP_SOURCE } from "./timestamps";

/**
 * Colors markdown source for the note editor: the result is painted under a transparent textarea,
 * so every character is kept exactly (only wrapped in spans) and lines up with what is typed.
 */

const span = (kind: string, text: string) => `<span class="md-${kind}">${escapeHtml(text)}</span>`;

// Order matters: code first so nothing inside it is read as bold or links.
const INLINE = new RegExp(
  [
    "(`+)([^`]*?)\\1", // 1,2 inline code
    "(\\*\\*|__)(?=\\S)(.+?)(?<=\\S)\\3", // 3,4 bold
    "(~~)(?=\\S)(.+?)(?<=\\S)~~", // 5,6 strike
    "(\\*|_)(?=\\S)(.+?)(?<=\\S)\\7", // 7,8 italic
    "(!?\\[)([^\\]\\n]*)(\\]\\()([^)\\s]*)(\\))", // 9-13 link / image
    "(https?:\\/\\/[^\\s<]+)", // 14 bare url
    `(${TIMESTAMP_SOURCE})`, // 15 time mark (16-18 its parts)
  ].join("|"),
  "g",
);

function inline(text: string): string {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    html += escapeHtml(text.slice(last, match.index));
    const [whole, tick, code, bold, boldText, strike, strikeText, em, emText, open, label, mid, url, close, bare, time] = match;
    if (tick) html += span("mark", tick) + span("code", code) + span("mark", tick);
    else if (bold) html += span("mark", bold) + `<span class="md-bold">${inline(boldText)}</span>` + span("mark", bold);
    else if (strike) html += span("mark", strike) + span("strike", strikeText) + span("mark", strike);
    else if (em) html += span("mark", em) + `<span class="md-em">${inline(emText)}</span>` + span("mark", em);
    else if (open) html += span("mark", open) + span("link", label) + span("mark", mid) + span("url", url) + span("mark", close);
    else if (bare) html += span("url", bare);
    else if (time) html += span("time", time);
    else html += escapeHtml(whole);
    last = match.index + whole.length;
  }
  return html + escapeHtml(text.slice(last));
}

function line(text: string): string {
  let match: RegExpMatchArray | null;
  if ((match = text.match(/^(\s{0,3}#{1,6}\s)(.*)$/))) return span("mark", match[1]) + `<span class="md-heading">${inline(match[2])}</span>`;
  if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(text)) return span("mark", text);
  if ((match = text.match(/^(\s*>+\s?)(.*)$/))) return span("mark", match[1]) + `<span class="md-quote">${inline(match[2])}</span>`;
  if ((match = text.match(/^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s)?(.*)$/))) {
    const [, indent, bullet, gap, task = "", rest] = match;
    return escapeHtml(indent) + span("list", bullet) + gap + (task ? span("task", task) : "") + inline(rest);
  }
  if (/^\s*\|.*\|\s*$/.test(text)) return inline(text).replace(/\|/g, '<span class="md-mark">|</span>');
  return inline(text);
}

export function highlightMarkdown(source: string): string {
  const parts: string[] = [];
  // An open fence: its language and the code lines so far, colored together when it closes.
  let fence: { lang: string; lines: string[] } | null = null;
  const flush = () => {
    if (!fence) return;
    if (fence.lines.length) {
      parts.push(`<span class="md-codeblock hljs">${highlightCode(fence.lines.join("\n"), fence.lang).html}</span>`);
    }
    fence = null;
  };

  for (const text of source.split("\n")) {
    const opening = text.match(/^\s{0,3}(```|~~~)\s*(\S*)/);
    if (opening) {
      if (fence) flush();
      else fence = { lang: opening[2], lines: [] };
      parts.push(span("fence", text));
    } else if (fence) fence.lines.push(text);
    else parts.push(line(text));
  }
  flush();
  // A final newline needs a character after it, or the last empty line has no height.
  return parts.join("\n") + " ";
}
