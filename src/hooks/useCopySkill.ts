import { useCallback, useState } from "react";
import { api } from "../api";
import { t } from "../i18n";
import type { Lecture } from "../types";
import { transcriptPath } from "../utils/review/quiz";
import { buildQuizPrompt, countWords } from "../utils/review/quizPrompt";
import { subtitlePlainText } from "../utils/transcript";

export type CopyState =
  | { status: "idle" | "copying" }
  | {
      status: "copied";
      lectures: Lecture[];
      words: number;
      /** Left out: their transcript is empty or can't be read. */
      skipped: Lecture[];
    }
  | { status: "failed"; message: string };

/** The lecture's transcript as plain text; empty when it can't be read. */
async function readTranscript(lecture: Lecture): Promise<string> {
  const path = transcriptPath(lecture);
  if (path === null) return "";
  try {
    return subtitlePlainText(await api.readTextFile(path)).trim();
  } catch {
    return "";
  }
}

/** Copies the skill with the transcripts of the chosen lectures. */
export function useCopySkill(durations: Record<string, number>) {
  const [state, setState] = useState<CopyState>({ status: "idle" });

  const copy = useCallback(
    async (chosen: Lecture[]) => {
      setState({ status: "copying" });
      const read = await Promise.all(
        chosen.map(async (lecture) => ({ lecture, transcript: await readTranscript(lecture) })),
      );
      const usable = read.filter(({ transcript }) => transcript !== "");
      if (usable.length === 0) {
        setState({ status: "failed", message: t("Las transcripciones elegidas están vacías o no se pueden leer.") });
        return;
      }
      const prompt = buildQuizPrompt(
        usable.map(({ lecture: { id, title }, transcript }) => ({ id, title, seconds: durations[id] ?? null, transcript })),
      );
      try {
        await navigator.clipboard.writeText(prompt);
        setState({
          status: "copied",
          lectures: usable.map(({ lecture }) => lecture),
          skipped: read.filter(({ transcript }) => transcript === "").map(({ lecture }) => lecture),
          words: countWords(prompt),
        });
      } catch {
        setState({ status: "failed", message: t("No se pudo copiar al portapapeles. Vuelve a intentarlo.") });
      }
    },
    [durations],
  );

  return { state, copy };
}
