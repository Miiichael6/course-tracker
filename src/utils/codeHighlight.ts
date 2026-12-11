import hljs from "highlight.js/lib/common";
import { escapeHtml } from "./linkify";

export interface HighlightedCode {
  html: string;
  /** Readable language name ("Python", "JavaScript"), the fence's word if unknown, or "Código". */
  language: string;
}

const CONFIDENT_GUESS = 5;
const WEAK_GUESS = 2;
/** Label of a block whose language isn't written and can't be told for sure. */
const UNNAMED = "Código";

/** "python" → "Python"; highlight.js names some with extra detail ("Python REPL"), kept as is. */
function displayName(name: string): string {
  return hljs.getLanguage(name)?.name ?? name;
}

/**
 * Syntax colors for code in notes. The language comes from the fence (```python); without one,
 * highlight.js guesses, and short or unclear snippets stay plain. The html only adds spans, so
 * every character is kept (the editor relies on that to line its colors up with the text).
 */
export function highlightCode(code: string, lang?: string): HighlightedCode {
  const name = lang?.trim().split(/\s+/)[0]?.toLowerCase();
  try {
    if (name && hljs.getLanguage(name)) {
      return { html: hljs.highlight(code, { language: name, ignoreIllegals: true }).value, language: displayName(name) };
    }
    if (!name && code.trim()) {
      // Guesses on short snippets are often wrong (console.log reads as C++), so only a confident
      // guess is named; a weak one still lends its colors under a neutral label.
      const guess = hljs.highlightAuto(code);
      if (guess.language && guess.relevance >= CONFIDENT_GUESS) return { html: guess.value, language: displayName(guess.language) };
      if (guess.language && guess.relevance >= WEAK_GUESS) return { html: guess.value, language: UNNAMED };
    }
  } catch {
    // Highlighting is cosmetic: fall back to plain text.
  }
  return { html: escapeHtml(code), language: name ?? UNNAMED };
}
