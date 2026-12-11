import type { Lecture } from "../../types";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

export interface LectureMenuTarget extends MenuPoint {
  lecture: Lecture;
}

interface Props {
  target: LectureMenuTarget;
  completed: boolean;
  onToggleComplete: (lecture: Lecture) => void;
  /** Marks every lecture before this one, and this one, as completed. */
  onCompleteUpTo: (lecture: Lecture) => void;
  onReveal: (path: string) => void;
  onClose: () => void;
}

/** Right-click menu of a lecture in the syllabus: its progress, and its files in the file explorer. */
export default function LectureContextMenu({ target, completed, onToggleComplete, onCompleteUpTo, onReveal, onClose }: Props) {
  const { lecture } = target;
  // A ".txt" can be both the transcript and a subtitle: it is listed once, as the transcript.
  const subtitles = lecture.subtitles.filter((subtitle) => subtitle.path !== lecture.transcript);
  const several = subtitles.length > 1;

  const items: ContextMenuItem[] = [
    {
      icon: completed ? "close" : "check",
      label: completed ? "Desmarcar como completada" : "Marcar como completada",
      onSelect: () => onToggleComplete(lecture),
    },
    { icon: "check", label: "Marcar como completado hasta aquí", onSelect: () => onCompleteUpTo(lecture) },
    "separator",
    { icon: "folder", label: "Mostrar en la carpeta", onSelect: () => onReveal(lecture.path) },
    ...(lecture.transcript
      ? [{ icon: "file", label: "Mostrar la transcripción", title: lecture.transcript, onSelect: () => onReveal(lecture.transcript!) } as const]
      : []),
    ...subtitles.map(
      (subtitle) =>
        ({
          icon: "file",
          label: `Mostrar los subtítulos${several ? ` (${subtitle.label})` : ""}`,
          title: subtitle.path,
          onSelect: () => onReveal(subtitle.path),
        }) as const,
    ),
  ];

  return <ContextMenu at={target} label={`Opciones de ${lecture.title}`} items={items} onClose={onClose} />;
}
