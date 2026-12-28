import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SubjectFilterState } from "../../hooks/useSubjectFilter";
import { t } from "../../i18n";
import type { Course, Lecture, Progress, Resource, Section } from "../../types";
import { filterSections, lectureExtensions, sectionStats } from "../../utils/course";
import { glideScroll } from "../../utils/glide";
import { completedBySubject, filterBySubjects, type CourseSubjects } from "../../utils/subjects";
import Icon from "../Icon";
import type { QuizActions } from "../review/quizActions";
import ExtensionFilter from "./ExtensionFilter";
import LectureContextMenu, { type LectureMenuTarget } from "./LectureContextMenu";
import SectionContextMenu, { type SectionMenuTarget } from "./SectionContextMenu";
import SectionItem from "./SectionItem";
import SubjectFilter from "./SubjectFilter";
import WorkFolderBar from "./WorkFolderBar";
import SubjectMenu, { type SubjectMenuTarget } from "./SubjectMenu";

/** Space left under the current lecture when the list scrolls down to it. */
const LECTURE_SCROLL_GAP = 72;

interface Props {
  course: Course;
  progress: Progress;
  thumbnails: Record<string, string>;
  currentId: string | null;
  quiz: QuizActions;
  subjects: CourseSubjects;
  subjectFilter: SubjectFilterState;
  /** A name, "" for no subject, or null to go back to the detected one. */
  onSetSubject: (lectureIds: string[], subject: string | null) => void;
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
  subjects,
  subjectFilter,
  onSetSubject,
  onSelect,
  onToggleComplete,
  onSetComplete,
  onOpenResource,
  onReveal,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const [showTypes, setShowTypes] = useState(false);
  const [extension, setExtension] = useState<string | null>(null);
  const [menu, setMenu] = useState<LectureMenuTarget | null>(null);
  const [sectionMenu, setSectionMenu] = useState<SectionMenuTarget | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeSectionMenu = useCallback(() => setSectionMenu(null), []);
  const [subjectMenu, setSubjectMenu] = useState<SubjectMenuTarget | null>(null);
  const closeSubjectMenu = useCallback(() => setSubjectMenu(null), []);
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

  // The lectures of the chosen subjects: what the search, the counts and "hasta aquí" work on.
  const subjectSections = useMemo(
    () => filterBySubjects(course.sections, subjects.byLecture, subjectFilter.selected),
    [course.sections, subjects.byLecture, subjectFilter.selected],
  );

  /** Ids of every lecture in study order (of the chosen subjects), up to and including the one where `isLast` holds. */
  const idsUpTo = useCallback(
    (isLast: (lecture: Lecture, section: Section) => boolean) => {
      const ids: string[] = [];
      for (const section of subjectSections) {
        for (const lecture of section.lectures) {
          ids.push(lecture.id);
          if (isLast(lecture, section)) return ids;
        }
      }
      return ids;
    },
    [subjectSections],
  );
  const listRef = useRef<HTMLDivElement>(null);

  const completed = useMemo(() => new Set(progress.completed), [progress.completed]);
  const completedPerSubject = useMemo(() => completedBySubject(subjects.byLecture, completed), [subjects.byLecture, completed]);
  const totalCompleted = useMemo(
    () => course.sections.flatMap((section) => section.lectures).filter((lecture) => completed.has(lecture.id)).length,
    [course.sections, completed],
  );
  const extensions = useMemo(() => lectureExtensions(subjectSections), [subjectSections]);
  // The chosen subjects may have no files of the chosen type, whose chip is then gone.
  const activeExtension = extension !== null && extensions.includes(extension) ? extension : null;
  const sections = useMemo(
    () => filterSections(subjectSections, query, activeExtension),
    [subjectSections, query, activeExtension],
  );
  const visibleLectures = subjectSections.reduce((sum, section) => sum + section.lectures.length, 0);
  // Stats come from the sections before searching, so searching doesn't change the counts.
  const statsById = useMemo(
    () => new Map(subjectSections.map((section) => [section.id, sectionStats(section, completed, progress.durations)])),
    [subjectSections, completed, progress.durations],
  );
  const filtering = query.trim() !== "" || activeExtension !== null || subjectFilter.selected.length > 0;
  const filterKey = filtering ? JSON.stringify([query.trim(), activeExtension, subjectFilter.selected]) : null;

  // Opening the course brings the current lecture's section to the top of the list. After that the list
  // only moves when the new lecture is out of view, and to its section when that one changed too.
  const locatedSection = useRef<Element | null>(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list || currentId === null) return;
    let toSection: boolean | null = null;
    return glideScroll(list, (from) => {
      const row = list.querySelector(".lecture-row--current");
      const section = row?.closest(".section-item");
      if (!row || !section) return null;
      const origin = list.getBoundingClientRect().top + list.clientTop - list.scrollTop;
      const sectionTop = section.getBoundingClientRect().top - origin;
      const { top, bottom } = row.getBoundingClientRect();
      // The section header stays pinned over the list, so what it covers isn't in view.
      const highest = top - origin - (section.firstElementChild?.clientHeight ?? 0);
      const lowest = bottom - origin - list.clientHeight;
      if (toSection === null) {
        const inView = from <= highest && from >= lowest;
        toSection = locatedSection.current === null || (locatedSection.current !== section && !inView);
        locatedSection.current = section;
      }
      // Far down a long section, its lecture wins: the pinned header still tells the section.
      if (toSection) return Math.max(sectionTop, lowest + LECTURE_SCROLL_GAP);
      return Math.min(Math.max(from, lowest), highest);
    });
  }, [currentId]);

  return (
    <aside className="sidebar">
      <header className="sidebar__header">
        <h2>{t("Contenido del curso")}</h2>
        <button className="icon-button" onClick={() => quiz.onCreate([])} title={t("Crear quizzes")}>
          <Icon name="gamepad" size={18} />
        </button>
        <button className="icon-button" onClick={onClose} title={t("Ocultar")}>
          <Icon name="close" size={16} />
        </button>
      </header>

      <WorkFolderBar courseId={course.id} />

      <div className="sidebar__tools">
        <label className="sidebar__search">
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder={t("Buscar clase o extensión")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {extensions.length > 1 && (
          <button
            className="sidebar__types"
            aria-expanded={showTypes}
            onClick={() => setShowTypes(!showTypes)}
            title={t("Filtrar por tipo de archivo")}
          >
            {activeExtension ?? t("Tipo")} <Icon name="chevronDown" size={14} />
          </button>
        )}
      </div>
      <ExtensionFilter extensions={extensions} expanded={showTypes} active={activeExtension} onChange={setExtension} />

      {subjects.list.length > 0 && (
        <SubjectFilter
          subjects={subjects.list}
          colors={subjects.colors}
          completed={completedPerSubject}
          filter={subjectFilter}
          totalLectures={course.totalLectures}
          totalCompleted={totalCompleted}
          hiddenLectures={course.totalLectures - visibleLectures}
        />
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
            subjects={subjects.byLecture}
            subjectColors={subjects.colors}
            filterKey={filterKey}
            onSelect={onSelect}
            onPlayQuiz={(lecture) => quiz.onPlay([lecture])}
            onToggleComplete={onToggleComplete}
            onOpenResource={onOpenResource}
            onLectureMenu={openMenu}
            onSectionMenu={openSectionMenu}
          />
        ))}
        {sections.length === 0 && <p className="sidebar__empty muted">
            {t("Ninguna clase coincide con {filters}.", {
              filters: [query.trim() && `"${query.trim()}"`, activeExtension && `.${activeExtension}`, ...subjectFilter.selected]
                .filter(Boolean)
                .join(", "),
            })}
          </p>}
      </div>
      {menu && (
        <LectureContextMenu
          target={menu}
          completed={completed.has(menu.lecture.id)}
          quiz={quiz}
          onToggleComplete={onToggleComplete}
          onCompleteUpTo={(lecture) => onSetComplete(idsUpTo((l) => l.id === lecture.id), true)}
          onPickSubject={(lectures) => setSubjectMenu({ lectures, x: menu.x, y: menu.y })}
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
          onPickSubject={(lectures) => setSubjectMenu({ lectures, x: sectionMenu.x, y: sectionMenu.y })}
          onReveal={onReveal}
          onClose={closeSectionMenu}
        />
      )}
      {subjectMenu && (
        <SubjectMenu
          target={subjectMenu}
          subjects={subjects}
          overrides={progress.subjects}
          onSetSubject={onSetSubject}
          onClose={closeSubjectMenu}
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
