import { t } from "../../i18n";
import type { CodeSample, Exercise } from "./exercises";

/** Turns a question written by Claude (see quiz-skill.md) into an exercise, or throws why it can't be used. */

type Raw = Record<string, unknown>;

const GAP = /\{\{(.+?)\}\}/g;

export function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(raw: Raw, field: string): string {
  const value = raw[field];
  if (typeof value !== "string" || value.trim() === "") throw new Error(t('falta "{field}"', { field }));
  return value;
}

function optionalText(raw: Raw, field: string): string {
  return typeof raw[field] === "string" ? raw[field] : "";
}

function list(raw: Raw, field: string, min: number): unknown[] {
  const value = raw[field];
  if (!Array.isArray(value) || value.length < min) throw new Error(t('"{field}" necesita al menos {min}', { field, min }));
  return value;
}

function texts(raw: Raw, field: string, min: number): string[] {
  return list(raw, field, min).map((item) => {
    if (typeof item !== "string" || item.trim() === "") throw new Error(t('"{field}" tiene un texto vacío', { field }));
    return item;
  });
}

function records(raw: Raw, field: string, min: number): Raw[] {
  return list(raw, field, min).map((item) => {
    if (!isRecord(item)) throw new Error(t('"{field}" no tiene el formato esperado', { field }));
    return item;
  });
}

/** The games tell their pieces apart by their text. */
function requireUnique(values: string[], field: string) {
  if (new Set(values).size < values.length) throw new Error(t('"{field}" tiene elementos repetidos', { field }));
}

function codeSample(raw: Raw): CodeSample {
  const { code } = raw;
  if (!isRecord(code)) throw new Error(t('falta "{field}"', { field: "code" }));
  return { source: text(code, "source").replace(/\r\n?/g, "\n"), language: optionalText(code, "language") };
}

/** "Un {{gato}} negro" -> segments ["Un ", " negro"], gaps ["gato"] */
function cloze(raw: Raw): { segments: string[]; gaps: string[] } {
  // Splitting by a pattern with one group alternates what surrounds the gaps with the gaps.
  const parts = text(raw, "text").split(GAP);
  if (parts.length < 2) throw new Error(t('"{field}" no tiene ningún hueco {example}', { field: "text", example: "{{…}}" }));
  return {
    segments: parts.filter((_, index) => index % 2 === 0),
    gaps: parts.filter((_, index) => index % 2 === 1).map((gap) => gap.trim()),
  };
}

function parseChoice(raw: Raw) {
  const options = texts(raw, "options", 2);
  requireUnique(options, "options");
  const answers = texts(raw, "correct", 1);
  requireUnique(answers, "correct");
  const correct = answers.map((answer) => options.indexOf(answer));
  if (correct.includes(-1)) throw new Error(t('"{field}" no coincide con ninguna opción', { field: "correct" }));
  return {
    kind: "choice" as const,
    options,
    correct,
    ...(raw.code ? { code: codeSample(raw) } : {}),
  };
}

function parseWordBank(raw: Raw) {
  const { segments, gaps } = cloze(raw);
  return { kind: "word-bank" as const, segments, answers: gaps, distractors: raw.distractors ? texts(raw, "distractors", 0) : [] };
}

function parseTyped(raw: Raw) {
  const { segments, gaps } = cloze(raw);
  const answers = gaps.map((gap) => gap.split("|").map((option) => option.trim()).filter(Boolean));
  if (answers.some((accepted) => accepted.length === 0)) throw new Error(t("un hueco no tiene respuesta"));
  return { kind: "typed" as const, segments, answers };
}

function parseMatch(raw: Raw) {
  const pairs = records(raw, "pairs", 2).map((pair) => ({ term: text(pair, "term"), definition: text(pair, "definition") }));
  requireUnique(pairs.map((pair) => pair.term), "pairs");
  requireUnique(pairs.map((pair) => pair.definition), "pairs");
  return { kind: "match" as const, pairs };
}

function parseOrder(raw: Raw) {
  const items = texts(raw, "items", 2);
  requireUnique(items, "items");
  const language = optionalText(raw, "language");
  return { kind: "order" as const, items, ...(language ? { language } : {}) };
}

function parseCategorize(raw: Raw) {
  const groups = records(raw, "groups", 2).map((group) => ({ name: text(group, "name"), items: texts(group, "items", 1) }));
  requireUnique(groups.map((group) => group.name), "groups");
  requireUnique(groups.flatMap((group) => group.items), "items");
  return { kind: "categorize" as const, groups };
}

function parseFindBug(raw: Raw) {
  const code = codeSample(raw);
  const faulty = text(raw, "bugLine").trim();
  const lines = code.source.split("\n").map((line) => line.trim());
  const bugLine = lines.indexOf(faulty);
  if (bugLine === -1) throw new Error(t('"{field}" no es una línea del código', { field: "bugLine" }));
  if (lines.lastIndexOf(faulty) !== bugLine) throw new Error(t('"{field}" aparece más de una vez en el código', { field: "bugLine" }));
  return { kind: "find-bug" as const, code, bugLine, fix: text(raw, "fix") };
}

function parseFlashcards(raw: Raw) {
  const cards = records(raw, "cards", 1).map((card) => ({ front: text(card, "front"), back: text(card, "back") }));
  requireUnique(cards.map((card) => card.front), "cards");
  return { kind: "flashcards" as const, cards };
}

function parseExplain(raw: Raw) {
  const keyPoints = texts(raw, "keyPoints", 1);
  requireUnique(keyPoints, "keyPoints");
  return { kind: "explain" as const, modelAnswer: text(raw, "modelAnswer"), keyPoints };
}

const PARSERS = {
  choice: parseChoice,
  "word-bank": parseWordBank,
  typed: parseTyped,
  match: parseMatch,
  order: parseOrder,
  categorize: parseCategorize,
  "find-bug": parseFindBug,
  flashcards: parseFlashcards,
  explain: parseExplain,
} satisfies Record<Exercise["kind"], (raw: Raw) => object>;

function isKind(type: unknown): type is Exercise["kind"] {
  return typeof type === "string" && Object.prototype.hasOwnProperty.call(PARSERS, type);
}

export function parseExercise(raw: unknown, id: string): Exercise {
  if (!isRecord(raw)) throw new Error(t("no tiene el formato esperado"));
  const { type } = raw;
  if (!isKind(type)) throw new Error(t('el minijuego "{type}" no existe', { type: String(type) }));
  return {
    id,
    prompt: text(raw, "prompt"),
    explanation: optionalText(raw, "explanation"),
    ...PARSERS[type](raw),
  };
}
