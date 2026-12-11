/** Rough paragraph length when a transcript has no line breaks of its own. */
const PARAGRAPH_CHARS = 480;

const CUE_TIMING = /^\s*(\d{1,2}:)?\d{1,2}:\d{1,2}[.,]\d{3}\s*-->/;

/**
 * The spoken text of an SRT or WebVTT file, as one run-on paragraph: without the header, cue
 * numbers, timings, notes and tags, and without the lines repeated by rolling captions.
 * Plain text comes back as it is.
 */
export function subtitlePlainText(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  if (!lines.some((line) => CUE_TIMING.test(line))) return text;

  const spoken: string[] = [];
  let inCue = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (CUE_TIMING.test(line)) {
      inCue = true;
      continue;
    }
    if (!line) {
      inCue = false;
      continue;
    }
    if (!inCue) continue; // header, cue number, NOTE or STYLE block
    const clean = line
      .replace(/<[^>]+>/g, "")
      .replace(/\{\\[^}]*\}/g, "")
      .trim();
    if (clean && clean !== spoken[spoken.length - 1]) spoken.push(clean);
  }
  return spoken.join(" ");
}

/**
 * Splits a transcript into paragraphs. Ones with line breaks keep them; a single run-on
 * line (common in exported transcripts) is grouped into sentences of about PARAGRAPH_CHARS.
 */
export function transcriptParagraphs(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const lines = trimmed.split(/\r?\n\s*\r?\n|\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > 1) return lines;

  const sentences = trimmed.match(/[^.!?…]+(?:[.!?…]+["»”)]*|$)\s*/g) ?? [trimmed];
  const paragraphs: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    current += sentence;
    if (current.length >= PARAGRAPH_CHARS) {
      paragraphs.push(current.trim());
      current = "";
    }
  }
  if (current.trim()) paragraphs.push(current.trim());
  return paragraphs;
}
