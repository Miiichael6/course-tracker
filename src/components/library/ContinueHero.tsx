import type { ContinueTarget } from "../../hooks/useContinueTarget";
import { useRecentThumbnails, recentKey } from "../../hooks/useRecentThumbnails";
import { useResumeFrame } from "../../hooks/useResumeFrame";
import { t, tn } from "../../i18n";
import { formatClock } from "../../utils/format";
import { remainingLabel } from "../../utils/remaining";
import Icon from "../Icon";
import { LECTURE_KIND_ICONS } from "../lectureKindIcons";

/** Study time "Solo 5 minutos" asks for before checking in. */
export const SHORT_SESSION_MINUTES = 5;

interface Props {
  target: ContinueTarget;
  onContinue: (target: ContinueTarget) => void;
  onShortSession: (target: ContinueTarget) => void;
  /** Opens another lecture of the same course. */
  onOpenLecture: (target: ContinueTarget, lectureId: string) => void;
}

/** Featured card above the courses: the lecture to pick up, one click away. */
export default function ContinueHero({ target, onContinue, onShortSession, onOpenLecture }: Props) {
  const { entry, courseId } = target;
  const thumbnails = useRecentThumbnails([{ courseId, lectureId: entry.lecture.id }]);
  const frame = useResumeFrame(entry.lecture, target.position);
  // The small cached thumbnail holds the place until the sharp frame is captured.
  const thumbnail = frame ?? thumbnails[recentKey({ courseId, lectureId: entry.lecture.id })];
  const watched = Math.round(target.lectureFraction * 100);
  const { section, lecture } = entry;
  // lecture.index counts across the whole course; the badge counts within the section.
  const lectureInSection = section.lectures.findIndex((item) => item.id === lecture.id) + 1;
  const time = target.duration
    ? target.position > 0
      ? `${formatClock(target.position)} / ${formatClock(target.duration)}`
      : formatClock(target.duration)
    : null;

  return (
    <section className="continue-hero" aria-label={t("Continuar donde lo dejaste")}>
      <button className="continue-hero__thumb" onClick={() => onContinue(target)} tabIndex={-1} aria-hidden="true">
        {thumbnail ? (
          <img src={thumbnail} alt="" className={frame ? "is-sharp" : ""} />
        ) : (
          <Icon name={LECTURE_KIND_ICONS[entry.lecture.kind]} size={36} />
        )}
        <span className="continue-hero__place">
          <span>
            {t("Sección {n} de {total}", { n: section.index, total: target.sectionCount })}
          </span>
          <span>
            {t("Clase {n} de {total}", { n: lectureInSection, total: section.lectures.length })}
          </span>
        </span>
        {time && <span className="continue-hero__time">{time}</span>}
        <span className="continue-hero__play">
          <Icon name="play" size={22} />
        </span>
        {watched > 0 && (
          <span className="continue-hero__watched">
            <span style={{ width: `${watched}%` }} />
          </span>
        )}
      </button>

      <div className="continue-hero__body">
        <strong className="continue-hero__title" title={entry.lecture.title}>
          {entry.lecture.title}
        </strong>
        <span className="continue-hero__course">
          {target.courseTitle} · {entry.section.title}
        </span>
        <div className="continue-hero__progress">
          <span className="progress" aria-hidden="true">
            <span className="progress__fill" style={{ width: `${target.coursePercent}%` }} />
          </span>
          <span>{t("{percent} % del curso", { percent: target.coursePercent })}</span>
        </div>
        <span className="continue-hero__remaining">{remainingLabel(target.remaining)}</span>
        <div className="continue-hero__actions">
          <button className="button" onClick={() => onContinue(target)}>
            <Icon name="play" size={16} /> {target.position > 0 ? t("Retomar · {time}", { time: formatClock(target.position) }) : t("Continuar")}
          </button>
          <button className="button button--ghost" onClick={() => onShortSession(target)}>
            {tn("Solo {n} minutos", SHORT_SESSION_MINUTES)}
          </button>
        </div>
      </div>

      {target.upcoming.length > 0 && (
        <div className="continue-hero__next">
          <h2>{t("A continuación")}</h2>
          <ol>
            {target.upcoming.map(({ entry: next, duration }) => (
              <li key={next.lecture.id}>
                <button onClick={() => onOpenLecture(target, next.lecture.id)} title={next.lecture.title}>
                  <Icon name={LECTURE_KIND_ICONS[next.lecture.kind]} size={16} />
                  <span>{next.lecture.title}</span>
                  {duration !== null && <time>{formatClock(duration)}</time>}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
