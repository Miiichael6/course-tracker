import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useCheckIn } from "../../hooks/useCheckIn";
import { useCourseProgress } from "../../hooks/useCourseProgress";
import { useDailyGoal } from "../../hooks/useDailyGoal";
import { useDurationProbe } from "../../hooks/useDurationProbe";
import { useFileActions } from "../../hooks/useFileActions";
import { useIdle } from "../../hooks/useIdle";
import { useMilestones } from "../../hooks/useMilestones";
import { usePlayerPreferences } from "../../hooks/usePlayerPreferences";
import { useQuizzes } from "../../hooks/useQuizzes";
import { useShortcuts } from "../../hooks/useShortcuts";
import { useStudyLog } from "../../hooks/useStudyLog";
import { useStudyTimer } from "../../hooks/useStudyTimer";
import { useSubjectFilter } from "../../hooks/useSubjectFilter";
import { useSubjects } from "../../hooks/useSubjects";
import { useThumbnails } from "../../hooks/useThumbnails";
import { useWatchHistory } from "../../hooks/useWatchHistory";
import { t } from "../../i18n";
import type { Course, Lecture, OpenOptions, Resource } from "../../types";
import { flattenLectures, initialLectureId, isMediaLecture } from "../../utils/course";
import { previewKind, type PreviewKind } from "../../utils/fileKinds";
import { localDateKey } from "../../utils/localDate";
import { withViewTransition } from "../../utils/motion";
import { loadSidebarWidth, saveSidebarWidth } from "../../utils/preferences";
import { clampSidebarWidth } from "../../utils/sidebarWidth";
import { dayProgress } from "../../utils/streak";
import { neighborsInSubjects } from "../../utils/subjects";
import Celebration from "../Celebration";
import QuizCreateDialog from "../review/QuizCreateDialog";
import QuizPlayerDialog from "../review/QuizPlayerDialog";
import type { QuizActions } from "../review/quizActions";
import LectureTabs from "../tabs/LectureTabs";
import LectureView from "../viewer/LectureView";
import NextUpOverlay from "../viewer/NextUpOverlay";
import ResourcePreview from "../viewer/ResourcePreview";
import CheckInToast from "./CheckInToast";
import LectureToolbar from "./LectureToolbar";
import Sidebar from "./Sidebar";
import SidebarResizer from "./SidebarResizer";
import TheaterCoursePanel from "./TheaterCoursePanel";
import TopBar from "./TopBar";

/** Watching a video this long without touching anything dims everything around it. */
const FOCUS_DELAY_MS = 2 * 60_000;

interface Props {
  course: Course;
  options: OpenOptions;
  onBack: () => void;
}

export default function CoursePlayer({ course, options, onBack }: Props) {
  const entries = useMemo(() => flattenLectures(course), [course]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  // Media lecture whose playback is advancing right now, if any.
  const [playingId, setPlayingId] = useState<string | null>(null);
  const current = useMemo(() => entries.find((entry) => entry.lecture.id === currentId) ?? null, [entries, currentId]);
  // Documents count as studied while on screen; videos and audios only while playing.
  const studying = current !== null && (!isMediaLecture(current.lecture) || playingId === current.lecture.id);
  const idle = useIdle(FOCUS_DELAY_MS);
  const [lightsOff, setLightsOff] = useState(false);
  const toggleLights = useCallback(() => setLightsOff((off) => !off), []);
  const focused = idle && current?.lecture.kind === "video" && playingId === current.lecture.id;
  const [goal] = useDailyGoal();
  const studyLog = useStudyLog();
  const goalMet = studyLog.loaded ? dayProgress(studyLog.log, goal, localDateKey(new Date())).met : null;
  const checkIn = useCheckIn(options.checkInMinutes);
  const { recordCompletion } = useStudyTimer(course.id, studying, {
    onStudied: checkIn.addStudied,
    onRecorded: studyLog.reload,
  });
  const { progress, error, setComplete, setManyComplete, toggleComplete, setLastLecture, setDuration, setPosition, setNote, setSubject, positionOf } =
    useCourseProgress(course.id, recordCompletion);
  const subjects = useSubjects(course, progress?.subjects);
  const subjectFilter = useSubjectFilter(course.id, subjects.list);
  const { error: fileError, openExternal, revealInFolder } = useFileActions();
  const { preferences, updatePreferences } = usePlayerPreferences();
  // The lecture the app opens with waits for play; the ones the user moves to start by themselves.
  const [autoStart, setAutoStart] = useState(options.autoPlay ?? false);
  const [nextUp, setNextUp] = useState<Lecture | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1050);
  const [theater, setTheater] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(() => clampSidebarWidth(loadSidebarWidth(), window.innerWidth));
  const [preview, setPreview] = useState<{ resource: Resource; kind: PreviewKind } | null>(null);

  const { quizzes, error: quizError, addQuizzes, saveResult, clearResults } = useQuizzes(course.id);
  const [quizDialog, setQuizDialog] = useState<{ kind: "play" | "create"; lectures: Lecture[] } | null>(null);

  useDurationProbe(entries, progress, setDuration);
  const thumbnails = useThumbnails(course.id, entries);
  const celebration = useMilestones(course.id, entries, progress, goalMet);

  // Pick the starting lecture once the progress has loaded.
  useEffect(() => {
    if (progress && currentId === null) setCurrentId(initialLectureId(entries, progress, options.lectureId));
  }, [progress, currentId, entries, options.lectureId]);

  useEffect(() => {
    if (currentId) setLastLecture(currentId);
  }, [currentId, setLastLecture]);

  useWatchHistory(course.id, current);
  const { previous, next } = useMemo(
    () => neighborsInSubjects(entries, currentId ?? "", subjects.byLecture, subjectFilter.selected),
    [entries, currentId, subjects.byLecture, subjectFilter.selected],
  );
  // Changing the subject filter while the next lecture is being announced changes which one it is.
  useEffect(() => setNextUp((announced) => announced && (next?.lecture ?? null)), [next]);
  // Theater mode only applies to videos; other lectures keep the normal layout meanwhile.
  const canTheater = current?.lecture.kind === "video";
  const inTheater = theater && canTheater;
  // In theater mode the course content floats over the video instead of the sidebar.
  const showSidebar = sidebarOpen && !inTheater;

  const toggleSidebar = useCallback(() => {
    // Asking for the sidebar in theater mode leaves it, so the sidebar can show.
    withViewTransition(() => {
      if (inTheater) {
        setTheater(false);
        setSidebarOpen(true);
      } else setSidebarOpen((open) => !open);
    });
  }, [inTheater]);
  const closeSidebar = useCallback(() => withViewTransition(() => setSidebarOpen(false)), []);
  const toggleTheater = useCallback(() => withViewTransition(() => setTheater((on) => !on)), []);

  const goTo = useCallback((lecture: Lecture) => {
    setNextUp(null);
    setAutoStart(true);
    setCurrentId(lecture.id);
  }, []);

  /** Opens a lecture at a moment of its note: the saved position is where its player resumes. */
  const goToAt = useCallback(
    (lecture: Lecture, seconds: number) => {
      setPosition(lecture.id, seconds);
      goTo(lecture);
    },
    [setPosition, goTo],
  );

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

  const openQuizDialog = useCallback((kind: "play" | "create", lectures: Lecture[]) => {
    // Nothing keeps playing, or starts by itself, behind the dialog.
    setNextUp(null);
    document.querySelectorAll<HTMLMediaElement>("video, audio").forEach((media) => media.pause());
    setQuizDialog({ kind, lectures });
  }, []);
  const closeQuizDialog = useCallback(() => setQuizDialog(null), []);
  const quiz = useMemo<QuizActions>(
    () => ({
      quizzes,
      onPlay: (lectures) => openQuizDialog("play", lectures),
      onCreate: (lectures) => openQuizDialog("create", lectures),
    }),
    [quizzes, openQuizDialog],
  );

  const commitSidebarWidth = useCallback((width: number) => {
    setSidebarWidth(width);
    saveSidebarWidth(width);
  }, []);

  useShortcuts(preview === null && quizDialog === null, {
    next: () => next && goTo(next.lecture),
    previous: () => previous && goTo(previous.lecture),
    toggleSidebar,
    toggleLights,
    // Not in fullscreen, where theater mode has nothing to change.
    toggleTheater: () => canTheater && !document.fullscreenElement && toggleTheater(),
  });

  const shownError = error ?? fileError ?? quizError;

  return (
    <div
      className={`course-player ${showSidebar ? "" : "course-player--wide"} ${inTheater ? "course-player--theater" : ""} ${
        focused || lightsOff ? "course-player--focused" : ""
      } ${lightsOff && !focused ? "course-player--lights-off" : ""}`}
      style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}
    >
      <TopBar
        title={course.title}
        completed={progress?.completed.length ?? 0}
        total={course.totalLectures}
        sidebarOpen={showSidebar}
        onBack={onBack}
        onToggleSidebar={toggleSidebar}
        lightsOff={lightsOff}
        onToggleLights={toggleLights}
      />

      <main className="course-player__content">
        {shownError && <p className="alert">{shownError}</p>}
        {current && progress ? (
          <>
            <div
              className={`course-player__viewer course-player__viewer--${current.lecture.kind} ${
                inTheater ? "course-player__viewer--theater" : ""
              }`}
            >
              <LectureView
                lecture={current.lecture}
                startAt={positionOf(current.lecture.id)}
                autoPlay={autoStart}
                playbackRate={preferences.playbackRate}
                onPosition={(seconds) => setPosition(current.lecture.id, seconds)}
                onDuration={(seconds) => setDuration(current.lecture.id, seconds)}
                onComplete={() => setComplete(current.lecture.id, true)}
                onEnded={() => next && setNextUp(next.lecture)}
                // Going back after the end means staying: the next lecture is no longer announced.
                onSeek={() => setNextUp(null)}
                onRateChange={(playbackRate) => updatePreferences({ playbackRate })}
                onPlayingChange={(playing) => setPlayingId(playing ? current.lecture.id : null)}
                theater={canTheater ? { active: inTheater, onToggle: toggleTheater } : undefined}
                note={
                  current.lecture.kind === "video"
                    ? {
                        title: t("Clase {n}. {title}", { n: current.lecture.index, title: current.lecture.title }),
                        text: progress.notes[current.lecture.id] ?? "",
                        onChange: (text) => setNote(current.lecture.id, text),
                      }
                    : undefined
                }
              />
              {nextUp && (
                <NextUpOverlay
                  next={nextUp}
                  countdown={preferences.autoplay}
                  onPlay={playNextUp}
                  onCancel={() => setNextUp(null)}
                />
              )}
              {inTheater && (
                <TheaterCoursePanel
                  course={course}
                  progress={progress}
                  thumbnails={thumbnails}
                  currentId={currentId}
                  quiz={quiz}
                  subjects={subjects}
                  subjectFilter={subjectFilter}
                  onSetSubject={setSubject}
                  onSelect={goTo}
                  onToggleComplete={(lecture) => toggleComplete(lecture.id)}
                  onSetComplete={setManyComplete}
                  onOpenResource={openResource}
                  onReveal={revealInFolder}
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
              onSelectLectureAt={goToAt}
            />
          </>
        ) : (
          <p className="viewer-message muted">{emptyMessage(progress !== null, error !== null)}</p>
        )}
      </main>

      {showSidebar && progress && (
        <>
          <SidebarResizer width={sidebarWidth} onResize={setSidebarWidth} onCommit={commitSidebarWidth} />
          <Sidebar
            course={course}
            progress={progress}
            thumbnails={thumbnails}
            currentId={currentId}
            quiz={quiz}
            subjects={subjects}
            subjectFilter={subjectFilter}
            onSetSubject={setSubject}
            onSelect={goTo}
            onToggleComplete={(lecture) => toggleComplete(lecture.id)}
            onSetComplete={setManyComplete}
            onOpenResource={openResource}
            onReveal={revealInFolder}
            onClose={closeSidebar}
          />
        </>
      )}

      <div className="toast-stack">
        {checkIn.due && options.checkInMinutes && (
          <CheckInToast minutes={options.checkInMinutes} onKeepGoing={checkIn.dismiss} onStop={onBack} />
        )}
        {celebration.milestone && (
          <Celebration key={celebration.milestone.key} milestone={celebration.milestone} onDone={celebration.dismiss} />
        )}
      </div>

      {preview && (
        <ResourcePreview
          resource={preview.resource}
          kind={preview.kind}
          onOpenExternally={() => openExternal(preview.resource.path)}
          onReveal={() => revealInFolder(preview.resource.path)}
          onClose={closePreview}
        />
      )}

      {quizDialog?.kind === "create" && progress && (
        <QuizCreateDialog
          course={course}
          durations={progress.durations}
          quizzes={quizzes}
          suggested={quizDialog.lectures}
          onSave={addQuizzes}
          onPlay={quiz.onPlay}
          onClose={closeQuizDialog}
        />
      )}
      {quizDialog?.kind === "play" && (
        <QuizPlayerDialog
          lectures={quizDialog.lectures}
          quizzes={quizzes}
          onResult={saveResult}
          onClearResults={clearResults}
          onClose={closeQuizDialog}
        />
      )}
    </div>
  );
}

function emptyMessage(loaded: boolean, failed: boolean): string {
  if (loaded) return t("Este curso no tiene clases.");
  return failed ? t("No se pudo cargar el progreso del curso.") : t("Cargando el curso…");
}
