import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { frozenTexts, pluralForms, usedTexts } from "../../scripts/i18n.mjs";
import { LANGUAGE_CODES, LANGUAGES, type Messages } from "./languages.ts";
import { resolveLanguage } from "./resolveLanguage.ts";
import { createTranslator, PLACEHOLDER } from "./translate.ts";

const used: Map<string, boolean> = usedTexts();
const placeholders = (text: string) => [...new Set(text.match(PLACEHOLDER))].sort();

for (const code of LANGUAGE_CODES) {
  const messages: Messages = LANGUAGES[code].messages;

  test(`${code}: tiene todos los textos del código y ninguno de más (npm run i18n)`, () => {
    // Spanish is already in the code: its dictionary only holds plurals.
    const expected = [...used].filter(([, plural]) => plural || code !== "es").map(([text]) => text);
    assert.deepEqual(Object.keys(messages).sort(), expected.sort());
  });

  test(`${code}: cada texto está traducido y conserva sus parámetros`, () => {
    for (const [text, message] of Object.entries(messages)) {
      if (typeof message !== "string") assert.deepEqual(Object.keys(message).sort(), pluralForms(code).sort(), text);
      for (const form of typeof message === "string" ? [message] : Object.values(message)) {
        assert.ok(form.trim(), `sin traducir: ${text}`);
        // A form may leave the number out ("Empezar el quiz"), but nothing else.
        const kept = (list: string[]) => (typeof message === "string" ? list : list.filter((name) => name !== "{n}"));
        assert.deepEqual(kept(placeholders(form)), kept(placeholders(text)), text);
      }
    }
  });
}

test("ningún texto se queda fijo al cambiar de idioma (en constantes: label: () => t(…))", () => {
  assert.deepEqual(frozenTexts(), []);
});

test("Rust carga los mismos idiomas", () => {
  const rust = readFileSync(new URL("../../src-tauri/src/i18n.rs", import.meta.url), "utf8");
  const codes = [...rust.matchAll(/\("([\w-]+)", include_str!\("[^"]*\/([\w-]+)\.json"\)\)/g)];
  assert.deepEqual(codes.map(([, code]) => code), LANGUAGE_CODES);
  assert.ok(codes.every(([, code, file]) => code === file));
});

test("usa el idioma elegido, si no el del sistema y si no inglés", () => {
  assert.equal(resolveLanguage("fr", ["es-PE"]), "fr");
  assert.equal(resolveLanguage(null, ["es-PE", "en"]), "es");
  assert.equal(resolveLanguage(null, ["pt-PT"]), "pt-BR");
  assert.equal(resolveLanguage("xx", ["de", "it-IT"]), "it");
  assert.equal(resolveLanguage(null, ["de"]), "en");
});

test("elige la forma del plural y da formato a los números", () => {
  const ru = createTranslator("ru", LANGUAGES.ru.messages);
  assert.deepEqual([1, 2, 5, 21].map((n) => ru.tn("{n} clases", n)), ["1 урок", "2 урока", "5 уроков", "21 урок"]);
  const en = createTranslator("en", LANGUAGES.en.messages);
  assert.equal(en.tn("{n} palabras", 1234), "1,234 words");
  assert.equal(en.t("Abrir {title}", { title: "Rust" }), "Open Rust");
});

test("un texto sin traducir se muestra en español", () => {
  const { t, tn } = createTranslator("en", { Abrir: "" });
  assert.equal(t("Abrir"), "Abrir");
  assert.equal(tn("{n} clases", 3), "3 clases");
});
