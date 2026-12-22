import { useEffect, useState, type CSSProperties } from "react";
import type { Lecture, Progress, Resource, Section } from "../../types";
import { watchedFraction, type SectionStats } from "../../utils/course";
import { formatClock, formatLength } from "../../utils/format";
import type { CourseQuizzes } from "../../utils/review/quiz";
import Icon from "../Icon";
import { LECTURE_KIND_ICONS } from "../lectureKindIcons";
import ProgressRing from "../ProgressRing";
import HoverTooltip from "./HoverTooltip";
import SubjectChip from "./SubjectChip";
import LectureThumbnail from "./LectureThumbnail";
import QuizButton from "./QuizButton";
import ResourceMenu from "./ResourceMenu";

const SECTION_RING_SIZE = 36;
const LECTURE_RING_SIZE = 20;

interface Props {
  section: Section;
  stats: SectionStats;
  progress: Progress;
  /** Video thumbnail URLs by lecture id. */
  thumbnails: Record<string, string>;
  currentId: string | null;
  quizzes: CourseQuizzes;
  /** Subject of each lecture that has one, by lecture id. */
  subjects: Map<string, string>;
  /** Color slot by subject name. */
  subjectColors: Map<string, number>;
  /** Identifies the active search and filters, null without any. Each new one unfolds the matching sections. */
  filterKey: string | null;
  onSelect: (lecture: Lecture) => void;
  onPlayQuiz: (lecture: Lecture) => void;
  onToggleComplete: (lecture: Lecture) => void;
  onOpenResource: (resource: Resource) => void;
  /** Right-click on a lecture. */
  onLectureMenu: (lecture: Lecture, event: React.MouseEvent) => void;
  /** Right-click on the section header. */
  onSectionMenu: (section: Section, event: React.MouseEvent) => void;
}

export default function SectionItem({
  section,
  stats,
  progress,
  thumbnails,
  currentId,
  quizzes,
  subjects,
  subjectColors,
  filterKey,
  onSelect,
  onPlayQuiz,
  onToggleComplete,
  onOpenResource,
  onLectureMenu,
  onSectionMenu,
}: Props) {
  const containsCurrent = section.lectures.some((lecture) => lecture.id === currentId);
  const [open, setOpen] = useState(containsCurrent);
  // The filter this section was folded under: apart from `open`, which comes back when the filter is cleared.
  const [foldedFilter, setFoldedFilter] = useState<string | null>(null);

  // Moving to a lecture of a collapsed section unfolds it.
  useEffect(() => {
    if (!containsCurrent) return;
    setOpen(true);
    setFoldedFilter(null);
  }, [containsCurrent]);

  const expanded = filterKey === null ? open : foldedFilter !== filterKey;
  const toggle = () => {
    if (filterKey === null) setOpen(!expanded);
    else setFoldedFilter(expanded ? filterKey : null);
  };
  // The list stays mounted while it folds away, and gets "is-open" a frame after mounting
  // so its height animates from zero in both directions.
  const [mounted, setMounted] = useState(expanded);
  const [shown, setShown] = useState(expanded);
  useEffect(() => {
    if (!expanded) {
      setShown(false);
      return;
    }
    setMounted(true);
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, [expanded]);
  const summary = `${stats.done}/${stats.total}${stats.seconds > 0 ? ` · ${formatLength(stats.seconds)}` : ""}`;

  return (
    <section className="section-item">
      <button
        className="section-item__header"
        onClick={toggle}
        onContextMenu={(event) => onSectionMenu(section, event)}
        aria-expanded={expanded}
      >
        <ProgressRing
          circular
          value={stats.total > 0 ? stats.done / stats.total : 0}
          size={SECTION_RING_SIZE}
          done={stats.total > 0 && stats.done === stats.total}
          showLabel
        />
        <span className="section-item__heading">
          <strong>
            Sección {section.index}: {section.title}
          </strong>
          <span className="section-item__summary">{summary}</span>
        </span>
        <Icon name="chevronDown" className={`section-item__chevron ${expanded ? "is-open" : ""}`} />
      </button>

      {mounted && (
        <div
          className={`section-item__body ${shown ? "is-open" : ""}`}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && !shown) setMounted(false);
          }}
        >
          <ul className="section-item__lectures">
            {section.lectures.map((lecture, order) => {
              const isCurrent = lecture.id === currentId;
              const isDone = progress.completed.includes(lecture.id);
              const watched = watchedFraction(lecture, progress);
              const duration = progress.durations[lecture.id];
              const quiz = quizzes[lecture.id];
              const hasResources = lecture.resources.length > 0;
              const subject = subjects.get(lecture.id);
              const quizButton = quiz?.status === "ready" && (
                <QuizButton quiz={quiz} lectureTitle={lecture.title} onClick={() => onPlayQuiz(lecture)} />
              );
              return (
                <li
                  key={lecture.id}
                  className={`lecture-row ${isCurrent ? "lecture-row--current" : ""}`}
                  style={{ "--stagger": order } as CSSProperties}
                  onContextMenu={(event) => onLectureMenu(lecture, event)}
                >
                  <button
                    className="lecture-row__ring"
                    onClick={() => onToggleComplete(lecture)}
                    aria-pressed={isDone}
                    title={
                      isDone
                        ? "Completada · pulsa para desmarcarla"
                        : `${Math.round(watched * 100)}% visto · pulsa para marcarla completada`
                    }
                  >
                    <ProgressRing circular value={watched} size={LECTURE_RING_SIZE} done={isDone} />
                  </button>
                  <div className="lecture-row__main">
                    {lecture.kind === "video" && <LectureThumbnail src={thumbnails[lecture.id]} />}
                    <span className="lecture-row__text">
                      <button className="lecture-row__title" onClick={() => onSelect(lecture)}>
                        <HoverTooltip className="lecture-row__title-text" tooltip={lecture.title}>
                          {lecture.index}. {lecture.title}
                        </HoverTooltip>
                      </button>
                      <span className="lecture-row__meta">
                        <Icon name={LECTURE_KIND_ICONS[lecture.kind]} size={14} />
                        {duration ? formatClock(duration) : lecture.ext.toUpperCase()}
                        {subject && (
                          <SubjectChip name={subject} color={subjectColors.get(subject)} onClick={() => onSelect(lecture)} />
                        )}
                        {!hasResources && quizButton}
                        {quiz?.status === "none" && <span title={quiz.reason}>· Sin quiz</span>}
                      </span>
                    </span>
                  </div>
                  {hasResources && (
                    <div className="lecture-row__actions">
                      <ResourceMenu resources={lecture.resources} onOpen={onOpenResource} />
                      {quizButton}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
