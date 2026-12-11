import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lecture, Progress, Resource } from "../../types";
import { courseStats, lecturesWithNotes, type LectureEntry } from "../../utils/course";
import { loadLectureTab, saveLectureTab, LECTURE_TABS, type LectureTab } from "../../utils/preferences";
import Icon from "../Icon";
import NotesTab from "./NotesTab";
import OverviewTab from "./OverviewTab";
import ResourcesTab from "./ResourcesTab";
import TranscriptTab from "./TranscriptTab";

const TAB_LABELS: Record<LectureTab, string> = {
  overview: "Resumen",
  transcript: "Transcripción",
  resources: "Recursos",
  notes: "Notas",
};

interface Props {
  entries: LectureEntry[];
  current: LectureEntry;
  progress: Progress;
  onOpenResource: (resource: Resource) => void;
  onReveal: (path: string) => void;
  onNoteChange: (text: string) => void;
  onSelectLecture: (lecture: Lecture) => void;
  onSelectLectureAt: (lecture: Lecture, seconds: number) => void;
}

/** Overview, transcript, resources and notes under the viewer; the chosen tab is remembered across lectures and restarts. */
export default function LectureTabs({
  entries,
  current,
  progress,
  onOpenResource,
  onReveal,
  onNoteChange,
  onSelectLecture,
  onSelectLectureAt,
}: Props) {
  const [selected, setSelected] = useState(loadLectureTab);
  const stats = useMemo(() => courseStats(entries, progress), [entries, progress]);
  const allNotes = useMemo(() => lecturesWithNotes(entries, progress.notes), [entries, progress.notes]);
  const { lecture, section } = current;

  useEffect(() => saveLectureTab(selected), [selected]);

  // The transcript tab only exists for lectures that have one; the choice is kept for the next.
  const tabs = LECTURE_TABS.filter((tab) => tab !== "transcript" || lecture.transcript);
  const active = tabs.includes(selected) ? selected : "overview";

  const counts: Record<LectureTab, number> = {
    overview: 0,
    transcript: 0,
    resources: lecture.resources.length + section.resources.length,
    notes: allNotes.length,
  };

  const panels: Record<LectureTab, () => ReactNode> = {
    overview: () => (
      <OverviewTab stats={stats} lecture={lecture} section={section} onReveal={() => onReveal(lecture.path)} />
    ),
    transcript: () => (lecture.transcript ? <TranscriptTab path={lecture.transcript} /> : null),
    resources: () => (
      <ResourcesTab
        lecture={lecture}
        section={section}
        onOpen={onOpenResource}
        onReveal={(resource) => onReveal(resource.path)}
      />
    ),
    notes: () => (
      <NotesTab
        lecture={lecture}
        note={progress.notes[lecture.id] ?? ""}
        allNotes={allNotes}
        onChange={onNoteChange}
        onSelect={onSelectLecture}
        onSelectAt={onSelectLectureAt}
      />
    ),
  };

  return (
    <div className="lecture-tabs">
      <div className="tab-strip" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab}
            role="tab"
            id={`lecture-tab-${tab}`}
            aria-selected={tab === active}
            aria-controls="lecture-tab-panel"
            className={`tab-strip__tab ${tab === active ? "is-selected" : ""}`}
            onClick={() => setSelected(tab)}
          >
            {tab === "notes" && <Icon name="note" size={16} />}
            {TAB_LABELS[tab]}
            {counts[tab] > 0 && <span className="tab-strip__count">{counts[tab]}</span>}
          </button>
        ))}
      </div>
      <div
        key={active}
        className="lecture-tabs__panel"
        id="lecture-tab-panel"
        role="tabpanel"
        aria-labelledby={`lecture-tab-${active}`}
      >
        {panels[active]()}
      </div>
    </div>
  );
}
