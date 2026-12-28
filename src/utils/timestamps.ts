/**
 * Time marks written inside a note, like "[07:40] Kernel RBF": the note stays plain text, and the
 * marks are read from it to jump the video there and to list the note's moments.
 */

/** [mm:ss] or [h:mm:ss]. Kept in sync with the editor's highlighting (utils/markdownHighlight). */
export const TIMESTAMP_SOURCE = "\\[(?:(\\d{1,2}):)?(\\d{1,2}):([0-5]\\d)\\]";

export interface Moment {
  seconds: number;
  /** As written, without brackets: "07:40". */
  label: string;
  /** The rest of the line, without the marks and the markdown signs around words. */
  text: string;
}

export function toSeconds(hours: string | undefined, minutes: string, seconds: string): number {
  return Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** 135 → "02:15", 3725 → "1:02:05". */
export function formatTimestamp(totalSeconds: number): string {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = String(whole % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${String(minutes).padStart(2, "0")}:${seconds}`;
}

/** As the player writes its times: with the digits that `duration` needs, so the width never changes. */
export function formatPlayerTime(seconds: number, duration: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const twoDigits = (value: number) => String(value).padStart(2, "0");
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = twoDigits(whole % 60);
  if (duration >= 3600) return `${Math.floor(whole / 3600)}:${twoDigits(minutes)}:${rest}`;
  return `${duration >= 600 ? twoDigits(minutes) : minutes}:${rest}`;
}

/** Markdown signs that only style words, dropped from a moment's text. */
function plainLine(line: string): string {
  return line
    .replace(new RegExp(TIMESTAMP_SOURCE, "g"), "")
    .replace(/^\s*(#{1,6}\s+|>+\s?|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, "")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Every mark in the note, in time order; marks inside code blocks don't count. */
export function noteMoments(note: string): Moment[] {
  const moments: Moment[] = [];
  let inFence = false;
  for (const line of note.split("\n")) {
    if (/^\s{0,3}(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const text = plainLine(line);
    for (const match of line.matchAll(new RegExp(TIMESTAMP_SOURCE, "g"))) {
      moments.push({ seconds: toSeconds(match[1], match[2], match[3]), label: match[0].slice(1, -1), text });
    }
  }
  return moments.sort((a, b) => a.seconds - b.seconds);
}
