import type { ContinueTarget } from "../../hooks/useContinueTarget";
import { useRecentThumbnails, recentKey } from "../../hooks/useRecentThumbnails";
import { useResumeFrame } from "../../hooks/useResumeFrame";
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
}

/** Featured card above the courses: the lecture to pick up, one click away. */
export default function ContinueHero({ target, onContinue, onShortSession }: Props) {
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
    <section className="continue-hero" aria-label="Continuar donde lo dejaste">
      <button className="continue-hero__thumb" onClick={() => onContinue(target)} tabIndex={-1} aria-hidden="true">
        {thumbnail ? (
          <img src={thumbnail} alt="" className={frame ? "is-sharp" : ""} />
        ) : (
          <Icon name={LECTURE_KIND_ICONS[entry.lecture.kind]} size={36} />
        )}
        <span className="continue-hero__place">
          <span>
            Sección {section.index} de {target.sectionCount}
          </span>
          <span>
            Clase {lectureInSection} de {section.lectures.length}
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
        <span className="continue-hero__eyebrow">Continúa donde lo dejaste</span>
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
          <span>{target.coursePercent} % del curso</span>
        </div>
        <span className="continue-hero__remaining">{remainingLabel(target.remaining)}</span>
        <div className="continue-hero__actions">
          <button className="button" onClick={() => onContinue(target)}>
            <Icon name="play" size={16} /> {target.position > 0 ? `Retomar · ${formatClock(target.position)}` : "Continuar"}
          </button>
          <button className="button button--ghost" onClick={() => onShortSession(target)}>
            Solo {SHORT_SESSION_MINUTES} minutos
          </button>
        </div>
      </div>
    </section>
  );
}
