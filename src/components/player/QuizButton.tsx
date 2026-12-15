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
  const progress = answered > 0 ? `${solved} de ${total} resueltas` : null;
  return (
    <button
      className={`lecture-row__quiz ${solved === total ? "is-done" : ""}`}
      onClick={onClick}
      title={progress ? `Abrir el quiz · ${progress}` : "Abrir el quiz"}
      aria-label={`Abrir el quiz de ${lectureTitle}${progress ? `, ${progress}` : ""}`}
    >
      <Icon name="gamepad" size={14} /> Quiz{progress && ` ${solved}/${total}`}
    </button>
  );
}
