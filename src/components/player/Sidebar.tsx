import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Course, Lecture, Progress, Resource, Section } from "../../types";
import { filterSections, lectureExtensions, sectionStats } from "../../utils/course";
import Icon from "../Icon";
import type { QuizActions } from "../review/quizActions";
import LectureContextMenu, { type LectureMenuTarget } from "./LectureContextMenu";
import SectionContextMenu, { type SectionMenuTarget } from "./SectionContextMenu";
import SectionItem from "./SectionItem";

interface Props {
  course: Course;
  progress: Progress;
  thumbnails: Record<string, string>;
  currentId: string | null;
  quiz: QuizActions;
  onSelect: (lecture: Lecture) => void;
  onToggleComplete: (lecture: Lecture) => void;
  /** Marks or unmarks several lectures at once. */
  onSetComplete: (lectureIds: string[], complete: boolean) => void;
  onOpenResource: (resource: Resource) => void;
  /** Shows a file in the system file explorer. */
  onReveal: (path: string) => void;
  onClose: () => void;
}

export default function Sidebar({
  course,
  progress,
  thumbnails,
  currentId,
  quiz,
  onSelect,
  onToggleComplete,
  onSetComplete,
  onOpenResource,
  onReveal,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const [extension, setExtension] = useState<string | null>(null);
  const [menu, setMenu] = useState<LectureMenuTarget | null>(null);
  const [sectionMenu, setSectionMenu] = useState<SectionMenuTarget | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeSectionMenu = useCallback(() => setSectionMenu(null), []);
  const openMenu = useCallback((lecture: Lecture, event: React.MouseEvent) => {
    event.preventDefault();
    setSectionMenu(null);
    setMenu({ lecture, x: event.clientX, y: event.clientY });
  }, []);
  const openSectionMenu = useCallback((section: Section, event: React.MouseEvent) => {
    event.preventDefault();
    setMenu(null);
    setSectionMenu({ section, x: event.clientX, y: event.clientY });
  }, []);

  /** Ids of every lecture in study order, up to and including the one where `isLast` holds. */
  const idsUpTo = useCallback(
    (isLast: (lecture: Lecture, section: Section) => boolean) => {
      const ids: string[] = [];
      for (const section of course.sections) {
        for (const lecture of section.lectures) {
          ids.push(lecture.id);
          if (isLast(lecture, section)) return ids;
        }
      }
      return ids;
    },
    [course.sections],
  );
  const listRef = useRef<HTMLDivElement>(null);

  const completed = useMemo(() => new Set(progress.completed), [progress.completed]);
  const sections = useMemo(
    () => filterSections(course.sections, query, extension),
    [course.sections, query, extension],
  );
  const extensions = useMemo(() => lectureExtensions(course.sections), [course.sections]);
  // Stats come from the full sections, so searching doesn't change the counts.
  const statsById = useMemo(
    () => new Map(course.sections.map((section) => [section.id, sectionStats(section, completed, progress.durations)])),
    [course.sections, completed, progress.durations],
  );
  const searching = query.trim() !== "" || extension !== null;

  // Keep the current lecture visible when it changes (after its section unfolds).
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      listRef.current?.querySelector(".lecture-row--current")?.scrollIntoView({ block: "nearest" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [currentId]);

  return (
    <aside className="sidebar">
      <header className="sidebar__header">
        <h2>Contenido del curso</h2>
        <button className="icon-button" onClick={() => quiz.onCreate([])} title="Crear quizzes">
          <Icon name="gamepad" size={18} />
        </button>
        <button className="icon-button" onClick={onClose} title="Ocultar">
          <Icon name="close" size={16} />
        </button>
      </header>

      <label className="sidebar__search">
        <Icon name="search" size={16} />
        <input
          type="search"
          placeholder="Buscar clase o extensión (pdf, html…)"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {extensions.length > 1 && (
        <div className="sidebar__filters" role="group" aria-label="Filtrar por tipo de archivo">
          {extensions.map((ext) => (
            <button
              key={ext}
              type="button"
              className={`filter-chip${extension === ext ? " filter-chip--active" : ""}`}
              aria-pressed={extension === ext}
              onClick={() => setExtension((current) => (current === ext ? null : ext))}
            >
              {ext}
            </button>
          ))}
        </div>
      )}

      <div className="sidebar__list" ref={listRef}>
        {sections.map((section) => (
          <SectionItem
            key={section.id}
            section={section}
            stats={statsById.get(section.id)!}
            progress={progress}
            thumbnails={thumbnails}
            currentId={currentId}
            quizzes={quiz.quizzes}
            forceOpen={searching}
            onSelect={onSelect}
            onPlayQuiz={(lecture) => quiz.onPlay([lecture])}
            onToggleComplete={onToggleComplete}
            onOpenResource={onOpenResource}
            onLectureMenu={openMenu}
            onSectionMenu={openSectionMenu}
          />
        ))}
        {sections.length === 0 && <p className="sidebar__empty muted">
            Ninguna clase coincide
            {query.trim() && <> con "{query.trim()}"</>}
            {extension && <> en archivos .{extension}</>}.
          </p>}
      </div>
      {menu && (
        <LectureContextMenu
          target={menu}
          completed={completed.has(menu.lecture.id)}
          quiz={quiz}
          onToggleComplete={onToggleComplete}
          onCompleteUpTo={(lecture) => onSetComplete(idsUpTo((l) => l.id === lecture.id), true)}
          onReveal={onReveal}
          onClose={closeMenu}
        />
      )}
      {sectionMenu && (
        <SectionContextMenu
          target={sectionMenu}
          completed={completed}
          quiz={quiz}
          folder={sectionFolder(course, sectionMenu.section)}
          onSelect={onSelect}
          onSetComplete={(lectures, complete) => onSetComplete(lectures.map((l) => l.id), complete)}
          onCompleteUpTo={(section) => {
            const last = section.lectures[section.lectures.length - 1];
            if (last) onSetComplete(idsUpTo((l) => l.id === last.id), true);
          }}
          onReveal={onReveal}
          onClose={closeSectionMenu}
        />
      )}
    </aside>
  );
}

/** The section's folder on disk; the loose lectures at the top ("General") live in the course folder. */
function sectionFolder(course: Course, section: Section): string {
  if (section.id === "__root__") return course.root;
  const separator = course.root.includes("\\") ? "\\" : "/";
  return [course.root.replace(/[\\/]+$/, ""), ...section.id.split("/")].join(separator);
}
