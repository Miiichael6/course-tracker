import { useMemo, useRef, useState } from "react";
import { useAnimatedOpen } from "../../hooks/useAnimatedOpen";
import { useDailyGoal } from "../../hooks/useDailyGoal";
import { useDismiss } from "../../hooks/useDismiss";
import { useStudyLog } from "../../hooks/useStudyLog";
import { t, tn } from "../../i18n";
import { rich } from "../../i18n/rich";
import type { LibraryItem } from "../../types";
import { formatGoalAmount } from "../../utils/dailyGoal";
import { localDateKey } from "../../utils/localDate";
import { currentStreak, dayProgress } from "../../utils/streak";
import Icon from "../Icon";
import DailyGoalSettings from "./DailyGoalSettings";
import ReminderSettings from "./ReminderSettings";
import StudyMapDialog from "./StudyMapDialog";

interface Props {
  courses: LibraryItem[];
}

/** The streak in the library bar; a click opens the goal settings. */
export default function DailyGoal({ courses }: Props) {
  const [goal, setGoal] = useDailyGoal();
  const { log } = useStudyLog();
  const panel = useAnimatedOpen();
  const [mapOpen, setMapOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(panel.open, rootRef, panel.close);

  // Only courses still in the library count; a removed one just drops out.
  const tracked = useMemo(() => {
    const inLibrary = new Set(courses.map((course) => course.id));
    return { ...goal, courseIds: goal.courseIds.filter((id) => inLibrary.has(id)) };
  }, [goal, courses]);
  const today = localDateKey(new Date());
  const progress = dayProgress(log, tracked, today);
  const streak = currentStreak(log, tracked, today);
  const hasCourses = tracked.courseIds.length > 0;

  return (
    <div className="daily-goal" ref={rootRef}>
      <button
        className={`daily-goal__toggle ${hasCourses && progress.met ? "is-met" : ""}`}
        onClick={panel.toggle}
        aria-expanded={panel.open}
        aria-haspopup="dialog"
        title={hasCourses ? tn("Racha de {n} días", streak) : t("Elige qué cursos seguir")}
      >
        <span className={`daily-goal__streak ${streak > 0 ? "is-active" : ""}`}>
          <Icon name="flame" size={16} className="streak-flame" />
          <span key={streak} className="daily-goal__count">
            {streak}
          </span>
        </span>
      </button>
      {panel.mounted && (
        <div
          className={`daily-goal__panel ${panel.closing ? "is-closing" : ""}`}
          role="dialog"
          aria-label={t("Meta diaria")}
          onAnimationEnd={panel.onAnimationEnd}
        >
          <header className="daily-goal__header">
            <h2 className="daily-goal__title">{t("Meta diaria")}</h2>
            {hasCourses ? (
              <p className="daily-goal__summary">
                {rich("Hoy llevas {done} de {goal} · Racha de {streak}", {
                  done: <strong>{progress.done}</strong>,
                  goal: formatGoalAmount(goal.unit, progress.goal),
                  streak: <strong>{tn("{n} días", streak)}</strong>,
                })}
              </p>
            ) : (
              <p className="daily-goal__summary">{t("Marca los cursos que quieres seguir para empezar tu racha.")}</p>
            )}
            <p className="daily-goal__note">{t("Un día sin estudiar por semana no rompe la racha.")}</p>
            <button
              className="button button--ghost button--small daily-goal__map-button"
              onClick={() => {
                panel.close();
                setMapOpen(true);
              }}
            >
              {t("Ver mapa de estudio")}
            </button>
          </header>
          <DailyGoalSettings goal={goal} courses={courses} onChange={setGoal} />
          <ReminderSettings />
        </div>
      )}
      {mapOpen && <StudyMapDialog log={log} goal={goal} today={today} onClose={() => setMapOpen(false)} />}
    </div>
  );
}
