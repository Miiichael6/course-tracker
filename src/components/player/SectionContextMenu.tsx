import type { Lecture, Section } from "../../types";
import { isMediaLecture } from "../../utils/course";
import { quizState } from "../../utils/review/quiz";
import type { QuizActions } from "../review/quizActions";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

export interface SectionMenuTarget extends MenuPoint {
  section: Section;
}

interface Props {
  target: SectionMenuTarget;
  completed: Set<string>;
  quiz: QuizActions;
  /** The section's folder on disk, if it has one of its own. */
  folder: string | null;
  onSelect: (lecture: Lecture) => void;
  onSetComplete: (lectures: Lecture[], complete: boolean) => void;
  /** Marks every lecture of the sections before this one, and of this one, as completed. */
  onCompleteUpTo: (section: Section) => void;
  /** Opens the subject picker for these lectures. */
  onPickSubject: (lectures: Lecture[]) => void;
  onReveal: (path: string) => void;
  onClose: () => void;
}

/** The quizzes of the section's videos in a row, and creating them. */
function quizItems(section: Section, quiz: QuizActions): ContextMenuItem[] {
  const videos = section.lectures.filter(isMediaLecture);
  const states = new Set(videos.map((lecture) => quizState(lecture, quiz.quizzes).status));
  const items: ContextMenuItem[] = [];
  if (states.has("ready")) items.push({ icon: "gamepad", label: "Sesión de quiz", onSelect: () => quiz.onPlay(videos) });
  else if (!states.has("pending")) items.push({ icon: "gamepad", label: "Esta sección no tiene quiz" });
  if (states.has("ready") || states.has("pending") || states.has("none")) {
    items.push({ icon: "copy", label: "Crear quizzes de la sección", onSelect: () => quiz.onCreate(videos) });
  }
  return items;
}

/** Right-click menu of a section header: its progress as a whole, and its folder. */
export default function SectionContextMenu({
  target,
  completed,
  quiz,
  folder,
  onSelect,
  onSetComplete,
  onCompleteUpTo,
  onPickSubject,
  onReveal,
  onClose,
}: Props) {
  const { section } = target;
  const pending = section.lectures.filter((lecture) => !completed.has(lecture.id));
  const anyDone = pending.length < section.lectures.length;

  const items: ContextMenuItem[] = [
    {
      icon: "play",
      label: pending.length > 0 ? "Continuar la sección" : "Ver la sección desde el inicio",
      onSelect: section.lectures.length > 0 ? () => onSelect(pending[0] ?? section.lectures[0]) : undefined,
    },
    "separator",
    {
      icon: "check",
      label: "Marcar la sección como completada",
      onSelect: pending.length > 0 ? () => onSetComplete(section.lectures, true) : undefined,
    },
    {
      icon: "close",
      label: "Desmarcar toda la sección",
      onSelect: anyDone ? () => onSetComplete(section.lectures, false) : undefined,
    },
    { icon: "check", label: "Marcar como completado hasta aquí", onSelect: () => onCompleteUpTo(section) },
    "separator",
    ...quizItems(section, quiz),
    "separator",
    {
      icon: "tag",
      label: "Materia de toda la sección…",
      onSelect: section.lectures.length > 0 ? () => onPickSubject(section.lectures) : undefined,
    },
    "separator",
    { icon: "folder", label: "Mostrar en la carpeta", onSelect: folder ? () => onReveal(folder) : undefined },
  ];

  return <ContextMenu at={target} label={`Opciones de la sección ${section.title}`} items={items} onClose={onClose} />;
}
