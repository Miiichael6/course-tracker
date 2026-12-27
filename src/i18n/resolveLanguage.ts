import { LANGUAGE_CODES, type Language } from "./languages.ts";

const FALLBACK: Language = "en";

const baseOf = (tag: string) => tag.toLowerCase().split("-")[0];

/** The language the user chose or, without one, the first of the system's that the app has ("pt-PT" takes "pt-BR"). */
export function resolveLanguage(chosen: string | null, system: readonly string[]): Language {
  const saved = LANGUAGE_CODES.find((code) => code === chosen);
  if (saved) return saved;
  for (const tag of system) {
    const match = LANGUAGE_CODES.find((code) => baseOf(code) === baseOf(tag));
    if (match) return match;
  }
  return FALLBACK;
}
