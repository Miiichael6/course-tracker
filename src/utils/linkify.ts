const URL_PATTERN = /https?:\/\/[^\s<>"]+/g;
/** Punctuation that usually closes the sentence around a url rather than belonging to it. */
const TRAILING_PUNCTUATION = /[.,;:!?)\]'*]+$/;
const ONLY_URL = /^https?:\/\/\S+$/;

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Plain text as html with every http(s) url turned into a link. */
export function linkifyText(text: string): string {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(TRAILING_PUNCTUATION, "");
    html += escapeHtml(text.slice(last, match.index)) + `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`;
    last = match.index + url.length;
  }
  return html + escapeHtml(text.slice(last));
}

/** The url when the whole text is a single link (an "external resource" lecture), otherwise null. */
export function soleUrl(text: string): URL | null {
  const trimmed = text.trim();
  if (!ONLY_URL.test(trimmed)) return null;
  try {
    return new URL(trimmed);
  } catch {
    return null;
  }
}

/** Host and path of a url, with %20 and accents decoded so a person can read them. */
export function readableUrl(url: URL): { host: string; path: string } {
  let path = url.pathname + url.search;
  try {
    path = decodeURIComponent(path);
  } catch {
    // Malformed escapes: show the path as it is.
  }
  return { host: url.host.replace(/^www\./, ""), path: path === "/" ? "" : path };
}
