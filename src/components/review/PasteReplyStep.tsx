import { useState } from "react";
import { t } from "../../i18n";
import type { Lecture } from "../../types";
import type { CourseQuizzes } from "../../utils/review/quiz";
import { parseQuizReply, type ParsedReply } from "../../utils/review/quizReply";
import ReplyResult from "./ReplyResult";

interface Props {
  /** Every video of the course: the reply may be about any of them. */
  lectures: Lecture[];
  /** The ones last copied, to notice if Claude left any out. */
  copied: Lecture[];
  onSave: (quizzes: CourseQuizzes) => Promise<void>;
  onPlay: (lectures: Lecture[]) => void;
}

/** Takes Claude's reply and saves its quizzes. */
export default function PasteReplyStep({ lectures, copied, onSave, onPlay }: Props) {
  const [reply, setReply] = useState("");
  const [result, setResult] = useState<ParsedReply | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setResult(null);
    setError(null);
    try {
      const parsed = parseQuizReply(reply, lectures, copied);
      if (Object.keys(parsed.quizzes).length > 0) {
        await onSave(parsed.quizzes);
        setReply("");
      }
      setResult(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section className="quiz-step">
      <h3>{t("2. Pega aquí la respuesta de Claude")}</h3>
      <textarea
        className="review-textarea"
        rows={5}
        value={reply}
        onChange={(event) => setReply(event.target.value)}
        placeholder={t("Pega la respuesta completa. La app encuentra el JSON y lo guarda en tu PC.")}
        aria-label={t("Respuesta de Claude")}
        spellCheck={false}
      />
      <button className="button" disabled={reply.trim() === ""} onClick={create}>
        {t("Crear quizzes")}
      </button>
      <div aria-live="polite">
        {error && <p className="quiz-step__error">{error}</p>}
        {result && <ReplyResult result={result} lectures={lectures} onPlay={onPlay} />}
      </div>
    </section>
  );
}
