import { t } from "../../i18n";
import type { Lecture } from "../../types";
import type { Exercise } from "./exercises";
import { isRecord, parseExercise } from "./parseExercise";
import type { CourseQuizzes, LectureQuiz } from "./quiz";

export interface ParsedReply {
  quizzes: CourseQuizzes;
  /** What couldn't be used, in words for the user. */
  problems: string[];
}

const REPLY_START = /\{\s*"quizzes"/g;

/** Index just after the brace that closes the one at `start`, or -1 if the text ends before. */
function endOfObject(source: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (inString) {
      if (char === "\\") i++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return i + 1;
  }
  return -1;
}

/** The entries of every JSON block in the reply, wherever it is among Claude's own words. */
function readEntries(reply: string): unknown[] {
  const starts = [...reply.matchAll(REPLY_START)].map((match) => match.index);
  if (starts.length === 0) {
    throw new Error(
      t("No encontré el JSON de los quizzes. Copia la respuesta completa de Claude, con el bloque de código del final."),
    );
  }
  return starts.flatMap((start) => {
    const end = endOfObject(reply, start);
    if (end === -1) {
      throw new Error(
        t("El JSON está cortado. Copia la respuesta completa; si Claude se detuvo a la mitad, vuelve a pedirlo con menos videos."),
      );
    }
    let parsed: { quizzes: unknown };
    try {
      parsed = JSON.parse(reply.slice(start, end));
    } catch (e) {
      throw new Error(
        t("El JSON tiene un error de formato. Pídele a Claude que lo corrija y pégalo otra vez. ({error})", {
          error: (e as Error).message,
        }),
      );
    }
    if (!Array.isArray(parsed.quizzes)) throw new Error(t('"{field}" debería ser una lista.', { field: "quizzes" }));
    return parsed.quizzes;
  });
}

function parseQuestions(questions: unknown[], lecture: Lecture, problems: string[]): Exercise[] {
  return questions.flatMap((question, index) => {
    try {
      return [parseExercise(question, `${lecture.id}#${index + 1}`)];
    } catch (e) {
      problems.push(
        t("{title}: se descartó la pregunta {n} ({error}).", {
          title: lecture.title,
          n: index + 1,
          error: (e as Error).message,
        }),
      );
      return [];
    }
  });
}

function parseQuiz(entry: Record<string, unknown>, lecture: Lecture, problems: string[]): LectureQuiz | null {
  if (typeof entry.noQuiz === "string") {
    return { status: "none", reason: entry.noQuiz.trim() || t("No hay nada que practicar") };
  }
  const exercises = Array.isArray(entry.questions) ? parseQuestions(entry.questions, lecture, problems) : [];
  if (exercises.length > 0) return { status: "ready", exercises };
  problems.push(t("{title}: no quedó ninguna pregunta para usar.", { title: lecture.title }));
  return null;
}

/**
 * Reads Claude's whole reply. A question or video that can't be used is reported and left out;
 * throws only when there is nothing to read. `expected` are the videos Claude was asked about.
 */
export function parseQuizReply(reply: string, lectures: Lecture[], expected: Lecture[]): ParsedReply {
  const byId = new Map(lectures.map((lecture) => [lecture.id.normalize(), lecture]));
  const quizzes: CourseQuizzes = {};
  const problems: string[] = [];
  const mentioned = new Set<string>();
  for (const entry of readEntries(reply)) {
    const id = isRecord(entry) && typeof entry.video === "string" ? entry.video : "";
    const lecture = byId.get(id.trim().normalize());
    if (!isRecord(entry) || !lecture) {
      problems.push(t('"{id}" no es un video de este curso.', { id: id || t("sin id") }));
      continue;
    }
    mentioned.add(lecture.id);
    const quiz = parseQuiz(entry, lecture, problems);
    if (quiz) quizzes[lecture.id] = quiz;
  }
  for (const lecture of expected) {
    if (!mentioned.has(lecture.id)) problems.push(t("{title}: Claude no lo incluyó en la respuesta.", { title: lecture.title }));
  }
  return { quizzes, problems };
}
