/** The review exercises: plain data, so a deck can be written by hand, saved, or produced by an AI. */

export interface CodeSample {
  source: string;
  language: string;
}

interface ExerciseBase {
  id: string;
  /** Name of the minigame as the gallery lists it. */
  name: string;
  prompt: string;
  /** Why the answer is the answer, shown after checking. */
  explanation: string;
  /** Code the question is about. */
  code?: CodeSample;
}

export interface ChoiceExercise extends ExerciseBase {
  kind: "choice";
  options: string[];
  /** Indexes of the right options; with more than one, the player marks all that apply. */
  correct: number[];
}

/** Text with gaps: `segments` surrounds them, so it always has one more item than `answers`. */
export interface WordBankExercise extends ExerciseBase {
  kind: "word-bank";
  segments: string[];
  answers: string[];
  /** Wrong words mixed into the bank. */
  distractors: string[];
}

export interface TypedExercise extends ExerciseBase {
  kind: "typed";
  segments: string[];
  /** Accepted spellings of each gap; the first is the one shown as the answer. */
  answers: string[][];
}

export interface MatchExercise extends ExerciseBase {
  kind: "match";
  pairs: { term: string; definition: string }[];
}

export interface OrderExercise extends ExerciseBase {
  kind: "order";
  /** In the right order. */
  items: string[];
  /** Set when the items are lines of code. */
  language?: string;
}

export interface CategorizeExercise extends ExerciseBase {
  kind: "categorize";
  groups: { name: string; items: string[] }[];
}

export interface FindBugExercise extends ExerciseBase {
  kind: "find-bug";
  code: CodeSample;
  /** Zero-based. */
  bugLine: number;
  fix: string;
}

export interface FlashcardsExercise extends ExerciseBase {
  kind: "flashcards";
  cards: { front: string; back: string }[];
}

export interface ExplainExercise extends ExerciseBase {
  kind: "explain";
  modelAnswer: string;
  /** Ideas a good answer mentions. */
  keyPoints: string[];
}

export type Exercise =
  | ChoiceExercise
  | WordBankExercise
  | TypedExercise
  | MatchExercise
  | OrderExercise
  | CategorizeExercise
  | FindBugExercise
  | FlashcardsExercise
  | ExplainExercise;
