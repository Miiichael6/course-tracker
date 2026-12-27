import { t } from "../../i18n";
import { quizScore, type ReadyQuiz } from "../../utils/review/quiz";
import Icon from "../Icon";

interface Props {
  quiz: ReadyQuiz;
  lectureTitle: string;
  onClick: () => void;
}

/** Opens a lecture's quiz, and tells how it went once it has been started. */
export default function QuizButton({ quiz, lectureTitle, onClick }: Props) {
  const { answered, solved, total } = quizScore(quiz);
  const progress = answered > 0 ? t("{solved} de {total} resueltas", { solved, total }) : null;
  return (
    <button
      className={`lecture-row__quiz ${solved === total ? "is-done" : ""}`}
      onClick={onClick}
      title={progress ? `${t("Abrir el quiz")} · ${progress}` : t("Abrir el quiz")}
      aria-label={[t("Abrir el quiz de {title}", { title: lectureTitle }), progress].filter(Boolean).join(", ")}
    >
      <Icon name="gamepad" size={14} /> {t("Quiz")}{progress && ` ${solved}/${total}`}
    </button>
  );
}
