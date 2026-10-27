import { useCallback, useEffect, useMemo, useState } from "react";
import { useCourseProgress } from "../../hooks/useCourseProgress";
import { useDurationProbe } from "../../hooks/useDurationProbe";
import { useFileActions } from "../../hooks/useFileActions";
import { usePlayerPreferences } from "../../hooks/usePlayerPreferences";
import { useThumbnails } from "../../hooks/useThumbnails";
import type { Course, Lecture, Resource } from "../../types";
import { flattenLectures, initialLectureId, isMediaLecture, neighbors } from "../../utils/course";
import { previewKind, type PreviewKind } from "../../utils/fileKinds";
import LectureTabs from "../tabs/LectureTabs";
import LectureView from "../viewer/LectureView";
import NextUpOverlay from "../viewer/NextUpOverlay";
import ResourcePreview from "../viewer/ResourcePreview";
import LectureToolbar from "./LectureToolbar";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

interface Props {
  course: Course;
  onBack: () => void;
}

export default function CoursePlayer({ course, onBack }: Props) {
  const { progress, error, setComplete, toggleComplete, setLastLecture, setDuration, setPosition, setNote, positionOf } =
    useCourseProgress(course.id);
  const { error: fileError, openExternal, revealInFolder } = useFileActions();
  const { preferences, updatePreferences } = usePlayerPreferences();
  const entries = useMemo(() => flattenLectures(course), [course]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  // The lecture the app opens with waits for play; the ones the user moves to start by themselves.
  const [autoStart, setAutoStart] = useState(false);
  const [nextUp, setNextUp] = useState<Lecture | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [preview, setPreview] = useState<{ resource: Resource; kind: PreviewKind } | null>(null);

  useDurationProbe(entries, progress, setDuration);
  const thumbnails = useThumbnails(course.id, entries);

  // Pick the starting lecture once the progress has loaded.
  useEffect(() => {
    if (progress && currentId === null) setCurrentId(initialLectureId(entries, progress));
  }, [progress, currentId, entries]);

  useEffect(() => {
    if (currentId) setLastLecture(currentId);
  }, [currentId, setLastLecture]);

  const current = useMemo(() => entries.find((entry) => entry.lecture.id === currentId) ?? null, [entries, currentId]);
  const { previous, next } = useMemo(() => neighbors(entries, currentId ?? ""), [entries, currentId]);

  const goTo = useCallback((lecture: Lecture) => {
    setNextUp(null);
    setAutoStart(true);
    setCurrentId(lecture.id);
  }, []);

  const playNextUp = useCallback(() => nextUp && goTo(nextUp), [nextUp, goTo]);

  /** Previews what the app can show; anything else opens with the system. */
  const openResource = useCallback(
    (resource: Resource) => {
      const kind = previewKind(resource.ext);
      if (kind) setPreview({ resource, kind });
      else openExternal(resource.path);
    },
    [openExternal],
  );

  const closePreview = useCallback(() => setPreview(null), []);

  const shownError = error ?? fileError;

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
        {shownError && <p className="alert">{shownError}</p>}
        {current && progress ? (
          <>
            <div className={`course-player__viewer course-player__viewer--${current.lecture.kind}`}>
              <LectureView
                lecture={current.lecture}
                startAt={positionOf(current.lecture.id)}
                autoPlay={autoStart}
                playbackRate={preferences.playbackRate}
                onPosition={(seconds) => setPosition(current.lecture.id, seconds)}
                onDuration={(seconds) => setDuration(current.lecture.id, seconds)}
                onComplete={() => setComplete(current.lecture.id, true)}
                onEnded={() => next && setNextUp(next.lecture)}
                onRateChange={(playbackRate) => updatePreferences({ playbackRate })}
              />
              {nextUp && (
                <NextUpOverlay
                  next={nextUp}
                  countdown={preferences.autoplay}
                  onPlay={playNextUp}
                  onCancel={() => setNextUp(null)}
                />
              )}
            </div>
            <LectureToolbar
              lecture={current.lecture}
              section={current.section}
              completed={progress.completed.includes(current.lecture.id)}
              isMedia={isMediaLecture(current.lecture)}
              hasPrevious={previous !== null}
              hasNext={next !== null}
              autoplay={preferences.autoplay}
              onPrevious={() => previous && goTo(previous.lecture)}
              onNext={() => next && goTo(next.lecture)}
              onToggleComplete={() => toggleComplete(current.lecture.id)}
              onAutoplayChange={(autoplay) => updatePreferences({ autoplay })}
              onOpenExternally={() => openExternal(current.lecture.path)}
            />
            <LectureTabs
              entries={entries}
              current={current}
              progress={progress}
              onOpenResource={openResource}
              onReveal={revealInFolder}
              onNoteChange={(text) => setNote(current.lecture.id, text)}
              onSelectLecture={goTo}
            />
          </>
        ) : (
          <p className="viewer-message muted">{progress ? "Este curso no tiene clases." : "Cargando el curso…"}</p>
        )}
      </main>

      {sidebarOpen && progress && (
        <Sidebar
          course={course}
          progress={progress}
          thumbnails={thumbnails}
          currentId={currentId}
          onSelect={goTo}
          onToggleComplete={(lecture) => toggleComplete(lecture.id)}
          onOpenResource={openResource}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      {preview && (
        <ResourcePreview
          resource={preview.resource}
          kind={preview.kind}
          onOpenExternally={() => openExternal(preview.resource.path)}
          onReveal={() => revealInFolder(preview.resource.path)}
          onClose={closePreview}
        />
      )}
    </div>
  );
}
