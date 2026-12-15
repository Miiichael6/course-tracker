import type { Exercise } from "./exercises";

/** Each minigame and what it's good for, as the skill (quiz-skill.md) tells it to Claude. */
export const GAME_TYPES: Record<Exercise["kind"], { name: string; use: string }> = {
  choice: { name: "Elegir la correcta", use: "Ideas que se confunden, o predecir qué imprime un código" },
  "word-bank": { name: "Arrastrar la palabra", use: "Definiciones con palabras clave" },
  typed: { name: "Escribir la palabra", use: "Términos, comandos o funciones exactos" },
  match: { name: "Emparejar", use: "Conceptos con su definición" },
  order: { name: "Ordenar", use: "Pasos de un proceso o líneas de código" },
  categorize: { name: "Clasificar", use: "Elementos que van en grupos distintos" },
  "find-bug": { name: "Encontrar el error", use: "Código con un fallo típico" },
  flashcards: { name: "Tarjetas", use: "Términos sueltos para memorizar" },
  explain: { name: "Explicar con tus palabras", use: "La idea central del video" },
};

/** "Elegir la correcta ×2, Emparejar" */
export function describeGames(exercises: Exercise[]): string {
  const counts = new Map<string, number>();
  for (const { name } of exercises) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name)).join(", ");
}
