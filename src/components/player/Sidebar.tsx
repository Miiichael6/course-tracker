import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Course, Lecture, Progress, Resource } from "../../types";
import { filterSections, lectureExtensions, sectionStats } from "../../utils/course";
import Icon from "../Icon";
import LectureContextMenu, { type LectureMenuTarget } from "./LectureContextMenu";
import SectionItem from "./SectionItem";

interface Props {
  course: Course;
  progress: Progress;
  thumbnails: Record<string, string>;
  currentId: string | null;
  onSelect: (lecture: Lecture) => void;
  onToggleComplete: (lecture: Lecture) => void;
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
  onSelect,
  onToggleComplete,
  onOpenResource,
  onReveal,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const [extension, setExtension] = useState<string | null>(null);
  const [menu, setMenu] = useState<LectureMenuTarget | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const openMenu = useCallback(
    (lecture: Lecture, event: React.MouseEvent) => {
      event.preventDefault();
      setMenu({ lecture, x: event.clientX, y: event.clientY });
    },
    [],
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
            forceOpen={searching}
            onSelect={onSelect}
            onToggleComplete={onToggleComplete}
            onOpenResource={onOpenResource}
            onLectureMenu={openMenu}
          />
        ))}
        {sections.length === 0 && <p className="sidebar__empty muted">
            Ninguna clase coincide
            {query.trim() && <> con "{query.trim()}"</>}
            {extension && <> en archivos .{extension}</>}.
          </p>}
      </div>
      {menu && <LectureContextMenu target={menu} onReveal={onReveal} onClose={closeMenu} />}
    </aside>
  );
}
