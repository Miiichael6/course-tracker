import { t, tn } from "../../i18n";
import type { GoalSummary } from "../../types";
import { formatGoalAmount } from "../../utils/dailyGoal";
import Icon from "../Icon";
import ProgressRing from "../ProgressRing";

const RING_SIZE = 40;

/** The streak and today's goal ring, the widget's top row. */
export default function WidgetGoal({ summary }: { summary: GoalSummary }) {
  if (!summary.hasCourses) {
    return <p className="widget__hint">{t("Elige en la app los cursos de tu meta diaria para empezar la racha.")}</p>;
  }
  const met = summary.done >= summary.goal;
  const fraction = summary.goal > 0 ? summary.done / summary.goal : 0;

  return (
    <div className="widget__goal">
      <span className={`widget__streak ${summary.streak > 0 ? "is-active" : ""}`}>
        <Icon name="flame" size={20} className="streak-flame" />
        <strong>{summary.streak}</strong>
        <span>{tn("días", summary.streak)}</span>
      </span>
      <span className={`widget__today ${met ? "is-met" : ""}`}>
        <span className="widget__today-text">
          <strong>{met ? t("¡Meta cumplida!") : t("{done} de {total}", { done: summary.done, total: formatGoalAmount(summary.unit, summary.goal) })}</strong>
          <span>{t("hoy")}</span>
        </span>
        <ProgressRing value={fraction} size={RING_SIZE} done={met} />
      </span>
    </div>
  );
}
