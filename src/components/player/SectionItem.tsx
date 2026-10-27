import { useEffect, useState } from "react";
import type { Lecture, LectureKind, Section } from "../../types";
import type { SectionStats } from "../../utils/course";
import { formatClock, formatLength } from "../../utils/format";
import Icon, { type IconName } from "../Icon";

const KIND_ICONS: Record<LectureKind, IconName> = {
  video: "video",
  audio: "audio",
  html: "globe",
  pdf: "file",
  text: "file",
};

interface Props {
  section: Section;
  stats: SectionStats;
  completed: Set<string>;
  durations: Record<string, number>;
  currentId: string | null;
  /** Searching keeps every matching section expanded. */
  forceOpen: boolean;
  onSelect: (lecture: Lecture) => void;
  onToggleComplete: (lecture: Lecture) => void;
}

export default function SectionItem({
  section,
  stats,
  completed,
  durations,
  currentId,
  forceOpen,
  onSelect,
  onToggleComplete,
}: Props) {
  const containsCurrent = section.lectures.some((lecture) => lecture.id === currentId);
  const [open, setOpen] = useState(containsCurrent);

  // Moving to a lecture of a collapsed section unfolds it.
  useEffect(() => {
    if (containsCurrent) setOpen(true);
  }, [containsCurrent]);

  const expanded = open || forceOpen;
  const summary = `${stats.done}/${stats.total}${stats.seconds > 0 ? ` · ${formatLength(stats.seconds)}` : ""}`;

  return (
    <section className="section-item">
      <button className="section-item__header" onClick={() => setOpen(!expanded)} aria-expanded={expanded}>
        <span className="section-item__heading">
          <strong>
            Sección {section.index}: {section.title}
          </strong>
          <span className="section-item__summary">{summary}</span>
        </span>
        <Icon name="chevronDown" className={`section-item__chevron ${expanded ? "is-open" : ""}`} />
      </button>

      {expanded && (
        <ul className="section-item__lectures">
          {section.lectures.map((lecture) => {
            const isCurrent = lecture.id === currentId;
            const isDone = completed.has(lecture.id);
            const duration = durations[lecture.id];
            return (
              <li key={lecture.id} className={`lecture-row ${isCurrent ? "lecture-row--current" : ""}`}>
                <input
                  type="checkbox"
                  className="lecture-row__check"
                  checked={isDone}
                  onChange={() => onToggleComplete(lecture)}
                  title={isDone ? "Marcar como no completada" : "Marcar como completada"}
                />
                <button className="lecture-row__main" onClick={() => onSelect(lecture)}>
                  <span className="lecture-row__title">
                    {lecture.index}. {lecture.title}
                  </span>
                  <span className="lecture-row__meta">
                    <Icon name={KIND_ICONS[lecture.kind]} size={14} />
                    {duration ? formatClock(duration) : lecture.ext.toUpperCase()}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
