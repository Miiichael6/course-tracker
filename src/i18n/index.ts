import { LANGUAGES, type Language } from "./languages.ts";
import { resolveLanguage } from "./resolveLanguage.ts";
import { createTranslator, type Translator } from "./translate.ts";

export { LANGUAGE_CODES, LANGUAGES, type Language } from "./languages.ts";

const STORAGE_KEY = "pirate-course-tracker:language";

function storedLanguage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Language of the interface. It changes while the app is open: read it where it's used, don't keep it. */
export let language: Language = resolveLanguage(storedLanguage(), globalThis.navigator?.languages ?? []);

let translator = createTranslator(language, LANGUAGES[language].messages);
const listeners = new Set<() => void>();

/** Constants outside a component keep texts as functions, `label: () => t("Azul")`, to follow the language. */
export const t: Translator["t"] = (key, params) => translator.t(key, params);
export const tn: Translator["tn"] = (key, n, params) => translator.tn(key, n, params);

/** A value that depends on the language (a date format), created once for each one. */
export function perLanguage<T>(create: (language: Language) => T): () => T {
  let made: { language: Language; value: T } | null = null;
  return () => {
    if (made?.language !== language) made = { language, value: create(language) };
    return made.value;
  };
}

function showLanguage(): void {
  if (typeof document !== "undefined") document.documentElement.lang = language;
}

function applyLanguage(next: Language): void {
  if (next === language) return;
  language = next;
  translator = createTranslator(next, LANGUAGES[next].messages);
  showLanguage();
  listeners.forEach((listener) => listener());
}

/** Shows the whole interface in that language, without reloading, and remembers it. */
export function changeLanguage(next: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage unavailable: the language lasts until the app closes.
  }
  applyLanguage(next);
}

/** Calls `listener` after each change of language. Returns how to stop. */
export function onLanguageChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Changes this window's language when another one (the app, for the widget) changes it. */
export function followLanguage(): void {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) applyLanguage(resolveLanguage(event.newValue, navigator.languages));
  });
}

showLanguage();
