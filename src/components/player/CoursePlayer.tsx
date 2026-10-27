import { useCallback, useEffect, useMemo, useState } from "react";
import { useCourseProgress } from "../../hooks/useCourseProgress";
import type { Course, Lecture } from "../../types";
import { flattenLectures, initialLectureId } from "../../utils/course";
import LectureView from "../viewer/LectureView";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

interface Props {
  course: Course;
  onBack: () => void;
}

export default function CoursePlayer({ course, onBack }: Props) {
  const { progress, error, setComplete, toggleComplete, setLastLecture, setDuration, setPosition, positionOf } =
    useCourseProgress(course.id);
  const entries = useMemo(() => flattenLectures(course), [course]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Pick the starting lecture once the progress has loaded.
  useEffect(() => {
    if (progress && currentId === null) setCurrentId(initialLectureId(entries, progress));
  }, [progress, currentId, entries]);

  useEffect(() => {
    if (currentId) setLastLecture(currentId);
  }, [currentId, setLastLecture]);

  const current = useMemo(() => entries.find((entry) => entry.lecture.id === currentId) ?? null, [entries, currentId]);
  const selectLecture = useCallback((lecture: Lecture) => setCurrentId(lecture.id), []);

  return (
    <div className={`course-player ${sidebarOpen ? "" : "course-player--wide"}`}>
      <TopBar
        title={course.title}
        completed={progress?.completed.length ?? 0}
        total={course.totalLectures}
        sidebarOpen={sidebarOpen}
        onBack={onBack}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      <main className="course-player__content">
        {error && <p className="alert">{error}</p>}
        {current ? (
          <>
            <div className={`course-player__viewer course-player__viewer--${current.lecture.kind}`}>
              <LectureView
                lecture={current.lecture}
                startAt={positionOf(current.lecture.id)}
                onPosition={(seconds) => setPosition(current.lecture.id, seconds)}
                onDuration={(seconds) => setDuration(current.lecture.id, seconds)}
                onComplete={() => setComplete(current.lecture.id, true)}
              />
            </div>
            <div className="course-player__info">
              <p className="muted">
                Sección {current.section.index}: {current.section.title}
              </p>
              <h2>{current.lecture.title}</h2>
            </div>
          </>
        ) : (
          <p className="viewer-message muted">{progress ? "Este curso no tiene clases." : "Cargando el curso…"}</p>
        )}
      </main>

      {sidebarOpen && progress && (
        <Sidebar
          course={course}
          progress={progress}
          currentId={currentId}
          onSelect={selectLecture}
          onToggleComplete={(lecture) => toggleComplete(lecture.id)}
          onClose={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
