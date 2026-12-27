import { t } from "../../i18n";
import type { Lecture } from "../../types";
import type { Exercise } from "./exercises";
import { isPerfect, type Outcome } from "./grading";

export interface ReadyQuiz {
  status: "ready";
  exercises: Exercise[];
  /** How each question last went, by exercise id. Kept here so that a remade quiz starts clean. */
  results?: Record<string, Outcome>;
}

/** The quiz of a lecture, or the reason it has nothing to practice. */
export type LectureQuiz = ReadyQuiz | { status: "none"; reason: string };

/** Quizzes of a course by lecture id, as saved on disk. */
export type CourseQuizzes = Record<string, LectureQuiz>;

export type QuizState =
  | LectureQuiz
  /** It can have a quiz, but nobody has made it yet. */
  | { status: "pending" }
  | { status: "no-transcript" };

/** What the lecture's quiz is made from: its transcript or, without one, its subtitles. */
export function transcriptPath(lecture: Lecture): string | null {
  return lecture.transcript ?? (lecture.subtitles.length > 0 ? lecture.subtitles[0].path : null);
}

export function quizState(lecture: Lecture, quizzes: CourseQuizzes): QuizState {
  return quizzes[lecture.id] ?? { status: transcriptPath(lecture) === null ? "no-transcript" : "pending" };
}

/** How the player is doing in a quiz. */
export function quizScore({ exercises, results = {} }: ReadyQuiz) {
  const outcomes = exercises.flatMap(({ id }) => results[id] ?? []);
  return { answered: outcomes.length, solved: outcomes.filter(isPerfect).length, total: exercises.length };
}

/** Why a lecture has no quiz to play. */
export function missingQuizReason(state: Exclude<QuizState, { status: "ready" }>): string {
  if (state.status === "none") return state.reason;
  return state.status === "pending" ? t("Todavía no se ha creado") : t("No tiene transcripción");
}
