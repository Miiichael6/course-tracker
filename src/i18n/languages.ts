import en from "./locales/en.json" with { type: "json" };
import es from "./locales/es.json" with { type: "json" };
import fr from "./locales/fr.json" with { type: "json" };
import id from "./locales/id.json" with { type: "json" };
import it from "./locales/it.json" with { type: "json" };
import ptBR from "./locales/pt-BR.json" with { type: "json" };
import ru from "./locales/ru.json" with { type: "json" };
import vi from "./locales/vi.json" with { type: "json" };

/** Forms of a text that depends on a number, by the plural category of its language. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>>;
export type Messages = Record<string, string | PluralForms>;

type En = typeof en;
/** Every text of the app: its Spanish version. */
export type TextKey = { [K in keyof En]: En[K] extends string ? K : never }[keyof En];
/** Every text that changes with a number, written in plural: "{n} clases". */
export type PluralKey = Exclude<keyof En, TextKey>;

/**
 * The languages of the app, named in their own language and in the order of the picker. To add
 * one: its json in locales/, a row here and another in src-tauri/src/i18n.rs (README, "Idiomas").
 */
export const LANGUAGES = {
  es: { name: "Español", messages: es },
  en: { name: "English", messages: en },
  "pt-BR": { name: "Português (Brasil)", messages: ptBR },
  fr: { name: "Français", messages: fr },
  it: { name: "Italiano", messages: it },
  ru: { name: "Русский", messages: ru },
  id: { name: "Bahasa Indonesia", messages: id },
  vi: { name: "Tiếng Việt", messages: vi },
} satisfies Record<string, { name: string; messages: Messages }>;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_CODES = Object.keys(LANGUAGES) as Language[];
