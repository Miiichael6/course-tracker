import { useMemo, useState, type CSSProperties } from "react";
import { t, tn } from "../../i18n";
import type { StudyDay } from "../../types";
import type { DailyGoal } from "../../utils/dailyGoal";
import { formatLength } from "../../utils/format";
import { dayLabel, monthStarts, studyHeatmap, weekdayNames, weeklySummary, type HeatLevel } from "../../utils/heatmap";
import type { DateKey } from "../../utils/localDate";
import Icon from "../Icon";

const SECONDS_PER_MINUTE = 60;
const LEVELS: HeatLevel[] = [0, 1, 2, 3, 4];
/** Only every other weekday is named, so the labels don't crowd the small rows. */
const weekdayLabels = () => weekdayNames().map((name, index) => ([0, 2, 4].includes(index) ? name : ""));
/** Weeks this close to an edge align their tooltip to that edge so it isn't cut off. */
const TOOLTIP_EDGE_WEEKS = 4;

function tooltipAlignment(week: number, weeks: number): string {
  if (week < TOOLTIP_EDGE_WEEKS) return "is-start";
  return week >= weeks - TOOLTIP_EDGE_WEEKS ? "is-end" : "";
}

interface Props {
  log: StudyDay[];
  goal: Pick<DailyGoal, "unit" | "amount">;
  today: DateKey;
}

function changeLabel(changePercent: number | null): string | null {
  if (changePercent === null) return null;
  if (changePercent === 0) return t("Igual que la semana pasada");
  const percent = Math.abs(changePercent);
  return changePercent > 0
    ? t("{percent} % más que la semana pasada", { percent })
    : t("{percent} % menos que la semana pasada", { percent });
}

/** The year of study as a grid of days, with this week's summary above it. */
export default function StudyHeatmap({ log, goal, today }: Props) {
  const weeks = useMemo(() => studyHeatmap(log, goal, today), [log, goal, today]);
  const summary = useMemo(() => weeklySummary(log, today), [log, today]);
  const months = monthStarts(weeks);
  const studiedDays = weeks.flat().filter((day) => day.level > 0).length;
  const [hovered, setHovered] = useState<DateKey | null>(null);
  const change = changeLabel(summary.changePercent);

  return (
    <div className="study-map">
      <div className="study-map__summary">
        <div className="study-map__stat">
          <strong>{formatLength(summary.minutes * SECONDS_PER_MINUTE)}</strong>
          <span>{t("esta semana")}</span>
        </div>
        <div className="study-map__stat">
          <strong>{summary.lectures}</strong>
          <span>{tn("clases completadas", summary.lectures)}</span>
        </div>
        <div className="study-map__stat">
          <strong>{studiedDays}</strong>
          <span>{tn("días estudiados en el año", studiedDays)}</span>
        </div>
        {change && (
          <p
            className={`study-map__change ${summary.changePercent !== null && summary.changePercent < 0 ? "is-down" : "is-up"}`}
          >
            {!!summary.changePercent && <Icon name={summary.changePercent > 0 ? "arrowUp" : "arrowDown"} size={14} />}
            {change}
          </p>
        )}
      </div>

      <div className="study-map__scroll">
        <div className="study-map__grid" style={{ "--weeks": weeks.length } as CSSProperties}>
          <span className="study-map__corner" />
          <div className="study-map__months" aria-hidden="true">
            {months.map(([week, name]) => (
              <span key={week} style={{ gridColumn: week + 1 }}>
                {name}
              </span>
            ))}
          </div>
          <div className="study-map__weekdays" aria-hidden="true">
            {weekdayLabels().map((label, index) => (
              <span key={index}>{label}</span>
            ))}
          </div>
          <div className="study-map__days" role="img" aria-label={tn("Mapa de estudio: {n} días estudiados en el año", studiedDays)}>
            {weeks.map((week, weekIndex) =>
              week.map((day) => (
                <span
                  key={day.date}
                  style={{ "--week": weekIndex } as CSSProperties}
                  className={`study-map__day study-map__day--${day.level} ${day.future ? "is-future" : ""} ${
                    day.date === today ? "is-today" : ""
                  }`}
                  onMouseEnter={() => !day.future && setHovered(day.date)}
                  onMouseLeave={() => setHovered(null)}
                >
                  {hovered === day.date && <span className={`study-map__tooltip ${tooltipAlignment(weekIndex, weeks.length)}`}>{dayLabel(day)}</span>}
                </span>
              )),
            )}
          </div>
        </div>
      </div>

      <div className="study-map__legend" aria-hidden="true">
        <span>{t("Menos")}</span>
        {LEVELS.map((level) => (
          <span key={level} className={`study-map__day study-map__day--${level}`} />
        ))}
        <span>{t("Más")}</span>
        <span className="study-map__legend-note">{t("El tono fuerte marca los días con la meta cumplida.")}</span>
      </div>
    </div>
  );
}
