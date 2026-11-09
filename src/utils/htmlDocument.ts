/**
 * Html lectures are often loose fragments (a <style>, some markup and a <script>, no <head>)
 * exported from tools that expect the host page to provide design tokens such as
 * `--color-text-secondary` or `--border-radius-lg`. Loaded raw they render in Times with
 * broken colors and, lacking a charset, with mangled accents. We read them as utf-8 and
 * wrap them with a default stylesheet.
 */

/**
 * Always injected, first in <head>, so any css the page brings wins. Defines the common
 * design tokens and sane typography; selectors use :where() to keep zero specificity.
 */
const BASE_STYLE = `
:root {
  color-scheme: light;
  --font-sans: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;
  --font-serif: Georgia, "Times New Roman", serif;
  --font-mono: "Cascadia Mono", Consolas, ui-monospace, monospace;

  --color-text-primary: #1c1d1f;
  --color-text-secondary: #5f6368;
  --color-text-tertiary: #8b9095;
  --color-text-info: #1d4ed8;
  --color-text-success: #0f7a4f;
  --color-text-warning: #9a5b00;
  --color-text-danger: #b42318;

  --color-background-primary: #ffffff;
  --color-background-secondary: #f5f6f7;
  --color-background-tertiary: #eceef0;
  --color-background-info: #eaf1fe;
  --color-background-success: #e7f6ee;
  --color-background-warning: #fdf3e1;
  --color-background-danger: #fdecea;

  --color-border-primary: rgba(28, 29, 31, 0.4);
  --color-border-secondary: rgba(28, 29, 31, 0.24);
  --color-border-tertiary: rgba(28, 29, 31, 0.13);
  --color-border-info: #9bbcf5;
  --color-border-success: #9ad5b6;
  --color-border-warning: #f0c987;
  --color-border-danger: #f2aaa3;

  --border-radius-sm: 4px;
  --border-radius-md: 8px;
  --border-radius-lg: 12px;
  --border-radius-xl: 16px;
}
:where(html) {
  background: var(--color-background-primary);
  color: var(--color-text-primary);
  font: 15px/1.55 var(--font-sans);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
:where(body) { margin: 0; padding: 28px 32px 56px; }
:where(*, *::before, *::after) { box-sizing: border-box; }
:where(button, input, select, textarea) { font: inherit; color: inherit; }
:where(button) { cursor: pointer; }
:where(img, svg, video, canvas) { max-width: 100%; height: auto; }
:where(a) { color: var(--color-text-info); text-underline-offset: 2px; }
:where(code, kbd, samp, pre) { font-family: var(--font-mono); font-size: 0.9em; }
:where(::selection) { background: #cfe0fd; }

/* Grids of cards (marked by LAYOUT_SCRIPT): equal heights, footer pinned to the bottom. */
[data-pct-grid] { align-items: stretch !important; }
[data-pct-grid] > * { align-self: stretch !important; }
[data-pct-grid="cards"] { grid-auto-rows: 1fr !important; }
[data-pct-card] { display: flex !important; flex-direction: column !important; }
[data-pct-card] > :last-child { margin-top: auto; }
[data-pct-clickable] {
  transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1), box-shadow 0.22s ease,
    border-color 0.15s ease, background-color 0.15s ease !important;
}
[data-pct-clickable]:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px -12px rgba(28, 29, 31, 0.28), 0 2px 6px -2px rgba(28, 29, 31, 0.08);
}
[data-pct-clickable]:hover svg:last-child { transform: translateX(3px); }
[data-pct-clickable] svg { transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1); }

/* Entrances: cards rise in staggered, revealed panels fade in. Only "backwards" fill, so
   once finished the animation never overrides hover or the page's own transforms. */
@keyframes pct-rise { from { opacity: 0; transform: translateY(10px) scale(0.985); } }
@keyframes pct-fade { from { opacity: 0; transform: translateY(4px); } }
[data-pct-enter="rise"] {
  animation: pct-rise 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
  animation-delay: calc(var(--pct-i, 0) * 35ms);
}
[data-pct-enter="fade"] { animation: pct-fade 0.3s ease-out backwards; }

@media (prefers-reduced-motion: reduce) {
  [data-pct-enter] { animation: none !important; }
  [data-pct-clickable], [data-pct-clickable] svg { transition: none !important; }
  [data-pct-clickable]:hover, [data-pct-clickable]:hover svg:last-child { transform: none; }
}
`;

/** Only for pages that bring no css of their own: a readable, centered document. */
const DOCUMENT_STYLE = `
:where(body) { max-width: 820px; margin: 0 auto; padding: 40px 40px 72px; }
:where(h1, h2, h3, h4) { line-height: 1.25; font-weight: 600; margin: 1.6em 0 0.6em; }
:where(h1) { font-size: 1.9em; margin-top: 0; }
:where(h2) { font-size: 1.45em; padding-bottom: 0.3em; border-bottom: 1px solid var(--color-border-tertiary); }
:where(h3) { font-size: 1.2em; }
:where(p, ul, ol) { margin: 0 0 1em; }
:where(li + li) { margin-top: 0.25em; }
:where(hr) { border: none; border-top: 1px solid var(--color-border-tertiary); margin: 2em 0; }
:where(img) { border-radius: var(--border-radius-md); }
:where(:not(pre) > code) { padding: 0.15em 0.4em; border-radius: var(--border-radius-sm); background: var(--color-background-secondary); }
:where(pre) { padding: 14px 16px; overflow: auto; border-radius: var(--border-radius-md); background: var(--color-background-secondary); line-height: 1.45; }
:where(table) { border-collapse: collapse; margin: 0 0 1em; font-size: 0.95em; }
:where(th, td) { padding: 8px 12px; border: 1px solid var(--color-border-tertiary); text-align: left; }
:where(th) { background: var(--color-background-secondary); font-weight: 600; }
:where(blockquote) { margin: 0 0 1em; padding: 4px 16px; border-left: 4px solid var(--color-border-secondary); color: var(--color-text-secondary); }
`;

/**
 * With a <base> pointing at the lecture's folder, "#anchor" links would navigate the frame
 * away to the folder; keep them scrolling within the page instead.
 */
const ANCHOR_SCRIPT = `
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  var id = decodeURIComponent(a.getAttribute("href").slice(1));
  var el = id ? document.getElementById(id) || document.getElementsByName(id)[0] : document.body;
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
});
`;

/**
 * Pages build their grids however they like (inline styles, classes, rendered by their own
 * scripts), so css alone can't find them: mark every css grid and its cards, and replay
 * the entrance animation whenever content is inserted or a hidden panel is shown.
 */
const LAYOUT_SCRIPT = `
(function () {
  var INLINE = /^(A|B|BR|CODE|EM|I|IMG|SMALL|SPAN|STRONG|SUB|SUP|U)$/;
  var hidden = new WeakMap();

  function isCard(el) {
    if (el.children.length < 2 || getComputedStyle(el).display !== "block") return false;
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.textContent.trim()) return false;
      if (n.nodeType === 1 && INLINE.test(n.tagName)) return false;
    }
    return true;
  }

  function animate(el, kind, i) {
    el.removeAttribute("data-pct-enter");
    void el.offsetWidth;
    el.style.setProperty("--pct-i", String(Math.min(i || 0, 14)));
    el.setAttribute("data-pct-enter", kind);
  }

  function markGrid(grid, fresh) {
    if (!grid.hasAttribute("data-pct-grid")) { grid.setAttribute("data-pct-grid", ""); fresh = true; }
    Array.prototype.forEach.call(grid.children, function (child, i) {
      if (child.hasAttribute("data-pct-seen") && !fresh) return;
      child.setAttribute("data-pct-seen", "");
      if (isCard(child)) child.setAttribute("data-pct-card", "");
      if (getComputedStyle(child).cursor === "pointer") child.setAttribute("data-pct-clickable", "");
      animate(child, "rise", i);
    });
    var cards = grid.children.length > 1 &&
      Array.prototype.every.call(grid.children, function (c) { return c.hasAttribute("data-pct-card"); });
    grid.setAttribute("data-pct-grid", cards ? "cards" : "");
  }

  function scan(root, fresh) {
    if (root.nodeType !== 1) return;
    var all = [root].concat(Array.prototype.slice.call(root.querySelectorAll("*")));
    all.forEach(function (el) {
      var d = getComputedStyle(el).display;
      if (d === "grid" || d === "inline-grid") markGrid(el, fresh);
    });
  }

  function replay(el) {
    animate(el, "fade", 0);
    el.querySelectorAll("[data-pct-grid]").forEach(function (g) { markGrid(g, true); });
    scan(el, true);
  }

  function start() {
    scan(document.body, true);
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type === "childList") {
          m.addedNodes.forEach(function (n) { scan(n, false); });
          if (m.target.nodeType === 1 && m.target.hasAttribute("data-pct-grid")) markGrid(m.target, false);
          return;
        }
        var el = m.target, wasHidden = hidden.has(el) ? hidden.get(el) : /none|hidden/.test(m.oldValue || "");
        var isHidden = el.getClientRects().length === 0;
        hidden.set(el, isHidden);
        if (wasHidden && !isHidden) replay(el);
      });
    }).observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeOldValue: true,
      attributeFilter: ["style", "class", "hidden"],
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
`;

const HAS_OWN_CSS = /<style[\s>]|<link[^>]*rel\s*=\s*["']?stylesheet/i;

function headTags(html: string, baseHref: string): string {
  const tags = ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">'];
  if (!/<base[\s>]/i.test(html)) tags.push(`<base href="${baseHref}">`);
  tags.push(`<style data-default>${BASE_STYLE}</style>`);
  if (!HAS_OWN_CSS.test(html)) tags.push(`<style data-default>${DOCUMENT_STYLE}</style>`);
  tags.push(`<script>${ANCHOR_SCRIPT}${LAYOUT_SCRIPT}</script>`);
  return tags.join("");
}

/**
 * Standalone page for an html lecture: full documents get the defaults at the start of
 * their <head>; fragments are wrapped in a document. `baseHref` is the lecture's folder,
 * so relative images, styles and scripts keep resolving.
 */
export function buildHtmlDocument(html: string, baseHref: string): string {
  const head = headTags(html, baseHref);
  if (/<head[\s>]/i.test(html)) return html.replace(/<head(\s[^>]*)?>/i, (tag) => tag + head);
  if (/<html[\s>]/i.test(html)) return html.replace(/<html(\s[^>]*)?>/i, (tag) => `${tag}<head>${head}</head>`);
  return `<!doctype html><html lang="es"><head>${head}</head><body>${html}</body></html>`;
}
