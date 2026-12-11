import type { Lecture, Section } from "../../types";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

export interface SectionMenuTarget extends MenuPoint {
  section: Section;
}

interface Props {
  target: SectionMenuTarget;
  completed: Set<string>;
  /** The section's folder on disk, if it has one of its own. */
  folder: string | null;
  onSelect: (lecture: Lecture) => void;
  onSetComplete: (lectures: Lecture[], complete: boolean) => void;
  /** Marks every lecture of the sections before this one, and of this one, as completed. */
  onCompleteUpTo: (section: Section) => void;
  onReveal: (path: string) => void;
  onClose: () => void;
}

/** Right-click menu of a section header: its progress as a whole, and its folder. */
export default function SectionContextMenu({
  target,
  completed,
  folder,
  onSelect,
  onSetComplete,
  onCompleteUpTo,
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
    { icon: "folder", label: "Mostrar en la carpeta", onSelect: folder ? () => onReveal(folder) : undefined },
  ];

  return <ContextMenu at={target} label={`Opciones de la sección ${section.title}`} items={items} onClose={onClose} />;
}
