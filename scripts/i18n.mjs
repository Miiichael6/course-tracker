// Pone al día src/i18n/locales/*.json con los textos del código (`npm run i18n`): añade vacíos los
// que faltan, quita los que ya no se usan y dice qué queda por traducir. Con --check no escribe nada.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LOCALES = join(ROOT, "src/i18n/locales");
/** El español ya está en el código: su json solo lleva los plurales. */
const SOURCE = "es";
/** Funciones que reciben un texto como primer argumento, y si es plural. */
const FUNCTIONS = { t: false, rich: false, tn: true };
const RUST_CALL = /\bi18n::(tn?)\(\s*"((?:[^"\\]|\\.)*)"/g;

const files = (dir, pattern) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .map((file) => join(ROOT, dir, file))
    .filter((file) => pattern.test(file));

/** Los textos escritos en el primer argumento, también dentro de `a ? "x" : "y"`. */
function literals(node) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  return ts.isParenthesizedExpression(node) ? literals(node.expression) : [];
}

/** Los textos de la interfaz: si es plural, y si está fuera de toda función (no cambiaría con el idioma). */
function interfaceTexts() {
  const texts = [];
  for (const file of files("src", /(?<!\.test)\.tsx?$/)) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node, frozen) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && Object.hasOwn(FUNCTIONS, node.expression.text)) {
        const plural = FUNCTIONS[node.expression.text];
        for (const text of node.arguments.slice(0, 1).flatMap(literals)) texts.push({ text, plural, frozen });
      }
      ts.forEachChild(node, (child) => visit(child, frozen && !ts.isFunctionLike(node)));
    };
    visit(source, true);
  }
  return texts;
}

export function frozenTexts() {
  return interfaceTexts().filter(({ frozen }) => frozen).map(({ text }) => text);
}

/** Texto -> si es plural, de todo el código. */
export function usedTexts() {
  const used = new Map(interfaceTexts().map(({ text, plural }) => [text, plural]));
  for (const file of files("src-tauri/src", /\.rs$/)) {
    for (const [, name, text] of readFileSync(file, "utf8").matchAll(RUST_CALL)) used.set(JSON.parse(`"${text}"`), name === "tn");
  }
  return used;
}

/** Las formas de plural que usa un idioma ("one", "few", "many", "other") con números normales. */
export function pluralForms(language) {
  const rules = new Intl.PluralRules(language);
  return [...new Set([...Array.from({ length: 200 }, (_, n) => rules.select(n)), "other"])];
}

export function readLocales() {
  return readdirSync(LOCALES).map((file) => ({
    language: file.replace(".json", ""),
    path: join(LOCALES, file),
    messages: JSON.parse(readFileSync(join(LOCALES, file), "utf8")),
  }));
}

/** El mismo json con exactamente los textos usados; lo que falta queda vacío. */
export function syncLocale({ language, messages }, used) {
  const synced = {};
  for (const [text, plural] of [...used].sort(([a], [b]) => a.localeCompare(b, SOURCE))) {
    const current = messages[text];
    if (plural) synced[text] = Object.fromEntries(pluralForms(language).map((form) => [form, current?.[form] ?? ""]));
    else if (language !== SOURCE) synced[text] = typeof current === "string" ? current : "";
  }
  return synced;
}

export function untranslated(messages) {
  return Object.keys(messages).filter((text) => {
    const value = messages[text];
    return typeof value === "string" ? value === "" : Object.values(value).includes("");
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const used = usedTexts();
  let pending = 0;
  for (const locale of readLocales()) {
    const synced = syncLocale(locale, used);
    const missing = untranslated(synced);
    const unused = Object.keys(locale.messages).filter((text) => !Object.hasOwn(synced, text));
    pending += missing.length + (check ? unused.length : 0);
    if (!check) writeFileSync(locale.path, `${JSON.stringify(synced, null, 2)}\n`);
    console.log(`${locale.language}: ${missing.length} por traducir, ${unused.length} sin usar`);
    for (const text of missing) console.log(`  · ${text}`);
  }
  if (check && pending > 0) process.exitCode = 1;
}
