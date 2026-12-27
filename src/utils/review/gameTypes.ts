import { t } from "../../i18n";
import type { Exercise } from "./exercises";

/** Each minigame and what it's good for, as the skill (quiz-skill.md) tells it to Claude. */
export const GAME_TYPES: Record<Exercise["kind"], { name: () => string; use: () => string }> = {
  choice: { name: () => t("Elegir la correcta"), use: () => t("Ideas que se confunden, o predecir qué imprime un código") },
  "word-bank": { name: () => t("Arrastrar la palabra"), use: () => t("Definiciones con palabras clave") },
  typed: { name: () => t("Escribir la palabra"), use: () => t("Términos, comandos o funciones exactos") },
  match: { name: () => t("Emparejar"), use: () => t("Conceptos con su definición") },
  order: { name: () => t("Ordenar"), use: () => t("Pasos de un proceso o líneas de código") },
  categorize: { name: () => t("Clasificar"), use: () => t("Elementos que van en grupos distintos") },
  "find-bug": { name: () => t("Encontrar el error"), use: () => t("Código con un fallo típico") },
  flashcards: { name: () => t("Tarjetas"), use: () => t("Términos sueltos para memorizar") },
  explain: { name: () => t("Explicar con tus palabras"), use: () => t("La idea central del video") },
};

const severalCorrect = () => t("Elegir varias");

/** Names of the minigames by the token that stands for each one in quiz-skill.md. */
export function gameLabels(): Record<string, string> {
  const names = Object.entries(GAME_TYPES).map(([kind, { name }]) => [kind, name()]);
  return { ...Object.fromEntries(names), "choice-many": severalCorrect() };
}

/** The minigame of an exercise, as the player reads it. */
export function gameName(exercise: Exercise): string {
  const several = exercise.kind === "choice" && exercise.correct.length > 1;
  return several ? severalCorrect() : GAME_TYPES[exercise.kind].name();
}

/** "Elegir la correcta ×2, Emparejar" */
export function describeGames(exercises: Exercise[]): string {
  const counts = new Map<string, number>();
  for (const name of exercises.map(gameName)) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name)).join(", ");
}
