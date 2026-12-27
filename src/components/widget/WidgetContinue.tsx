import type { ContinueTarget } from "../../hooks/useContinueTarget";
import { t } from "../../i18n";
import { formatClock } from "../../utils/format";
import Icon from "../Icon";

/** "8:12" for an unstarted lecture, "quedan 3:05" for one already started; nothing until measured. */
function timeLabel(target: ContinueTarget): string | null {
  if (!target.duration) return null;
  if (target.position <= 0) return formatClock(target.duration);
  return t("quedan {time}", { time: formatClock(target.duration - target.position) });
}

interface Props {
  /** Null when there is nothing to continue yet (or while it loads). */
  target: ContinueTarget | null;
  onContinue: () => void;
}

/** The lecture to pick up and the button that opens the app on it. */
export default function WidgetContinue({ target, onContinue }: Props) {
  if (!target) {
    return (
      <div className="widget__continue">
        <span className="widget__lecture">
          <span className="widget__course">Pirate Course Tracker</span>
          <strong className="widget__title">{t("Abre un curso para empezar")}</strong>
        </span>
        <button className="button button--small widget__button" onClick={onContinue}>
          {t("Abrir")}
        </button>
      </div>
    );
  }
  const time = timeLabel(target);

  return (
    <div className="widget__continue">
      <span className="widget__lecture">
        <span className="widget__course" title={target.courseTitle}>
          {target.courseTitle}
        </span>
        <strong className="widget__title" title={target.entry.lecture.title}>
          {target.entry.lecture.title}
        </strong>
        <span className="widget__meta">
          {[
            t("Sección {n}", { n: target.entry.section.index }),
            t("{percent} % del curso", { percent: target.coursePercent }),
            time,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <button className="button button--small widget__button" onClick={onContinue}>
        <Icon name="play" size={14} /> {t("Continuar")}
      </button>
    </div>
  );
}
