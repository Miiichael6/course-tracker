import { t, tn } from "../../i18n";
import type { Lecture } from "../../types";
import { describeGames } from "../../utils/review/gameTypes";
import type { ParsedReply } from "../../utils/review/quizReply";
import Icon from "../Icon";

interface Props {
  result: ParsedReply;
  lectures: Lecture[];
  onPlay: (lectures: Lecture[]) => void;
}

/** What each video got from Claude's reply, and what couldn't be used. */
export default function ReplyResult({ result: { quizzes, problems }, lectures, onPlay }: Props) {
  const answered = lectures.filter((lecture) => quizzes[lecture.id]);
  const ready = answered.filter((lecture) => quizzes[lecture.id].status === "ready");
  return (
    <>
      {answered.length > 0 && (
        <dl className="quiz-results">
          {answered.map(({ id, title }) => {
            const quiz = quizzes[id];
            return (
              <div key={id}>
                <dt>{title}</dt>
                <dd>{quiz.status === "ready" ? describeGames(quiz.exercises) : t("Sin quiz: {reason}", { reason: quiz.reason })}</dd>
              </div>
            );
          })}
        </dl>
      )}
      {problems.length > 0 && (
        <ul className="quiz-step__problems">
          {problems.map((problem, index) => (
            <li key={index}>{problem}</li>
          ))}
        </ul>
      )}
      {ready.length > 0 && (
        <button className="button" onClick={() => onPlay(ready)}>
          <Icon name="play" size={16} /> {ready.length === 1 ? t("Empezar el quiz") : tn("Empezar los {n} quizzes", ready.length)}
        </button>
      )}
    </>
  );
}
