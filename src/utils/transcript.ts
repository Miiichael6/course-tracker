/** Rough paragraph length when a transcript has no line breaks of its own. */
const PARAGRAPH_CHARS = 480;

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
