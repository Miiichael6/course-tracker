import { language } from "../../i18n";
import { gameLabels } from "./gameTypes";
import skill from "./quiz-skill.md?raw";

/** Speaking pace used to guess the length of a video whose duration isn't known yet. */
const WORDS_PER_MINUTE = 150;

/** Questions for videos of up to `minutes`. */
const QUESTIONS_BY_LENGTH = [
  { minutes: 5, questions: 3 },
  { minutes: 15, questions: 5 },
  { minutes: 30, questions: 8 },
];
const QUESTIONS_FOR_LONG_VIDEOS = 12;

export interface VideoMaterial {
  id: string;
  title: string;
  /** Null when the video hasn't been measured. */
  seconds: number | null;
  transcript: string;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function questionsFor(minutes: number): number {
  return QUESTIONS_BY_LENGTH.find((step) => minutes <= step.minutes)?.questions ?? QUESTIONS_FOR_LONG_VIDEOS;
}

function videoBlock({ id, title, seconds, transcript }: VideoMaterial): string {
  const minutes = seconds === null ? countWords(transcript) / WORDS_PER_MINUTE : seconds / 60;
  return [
    "<video>",
    `id: ${id}`,
    `título: ${title}`,
    `preguntas: ${questionsFor(minutes)}`,
    "transcripción:",
    transcript,
    "</video>",
  ].join("\n");
}

/** The skill with its "%…%" filled in: the names of the minigames and the language of the quizzes, both as the app shows. */
function localizedSkill(): string {
  const languageName = new Intl.DisplayNames("es", { type: "language" }).of(language) ?? language;
  const values: Record<string, string> = { ...gameLabels(), idioma: languageName };
  return skill.trim().replace(/%([\w-]+)%/g, (token, name: string) => values[name] ?? token);
}

/** Everything Claude needs in one paste: the skill and the transcripts. */
export function buildQuizPrompt(videos: VideoMaterial[]): string {
  return [localizedSkill(), ...videos.map(videoBlock)].join("\n\n");
}
