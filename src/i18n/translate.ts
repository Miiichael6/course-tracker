import type { Messages, PluralForms, PluralKey, TextKey } from "./languages.ts";

export type Params = Record<string, string | number>;

/** "{name}" in a text, to be filled with a param. */
export const PLACEHOLDER = /\{(\w+)\}/g;

export interface Translator {
  /** The text in this language: `t("Abrir {title}", { title })`. */
  t: (key: TextKey, params?: Params) => string;
  /** The text in the form its number asks for, with the number as "{n}": `tn("{n} clases", 3)`. */
  tn: (key: PluralKey, n: number, params?: Params) => string;
}

/** Texts missing from `messages` show in Spanish, the language they are written in. */
export function createTranslator(language: string, messages: Messages): Translator {
  const plurals = new Intl.PluralRules(language);
  const numbers = new Intl.NumberFormat(language);

  const fill = (text: string, params: Params) =>
    text.replace(PLACEHOLDER, (placeholder, name: string) => {
      const value = params[name];
      if (value === undefined) return placeholder;
      return typeof value === "number" ? numbers.format(value) : value;
    });

  return {
    t(key, params = {}) {
      const text = messages[key];
      return fill(typeof text === "string" && text ? text : key, params);
    },
    tn(key, n, params = {}) {
      const forms = messages[key] as PluralForms | undefined;
      return fill(forms?.[plurals.select(n)] || forms?.other || key, { n, ...params });
    },
  };
}
