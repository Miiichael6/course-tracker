import { useState } from "react";
import { t, tn } from "../../i18n";
import type { Lecture } from "../../types";
import type { CourseSubjects, SubjectOverrides } from "../../utils/subjects";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

export interface SubjectMenuTarget extends MenuPoint {
  /** One lecture, or every lecture of a section. */
  lectures: Lecture[];
}

interface Props {
  target: SubjectMenuTarget;
  subjects: CourseSubjects;
  overrides: SubjectOverrides;
  /** A name, "" for no subject, or null to go back to the detected one. */
  onSetSubject: (lectureIds: string[], subject: string | null) => void;
  onClose: () => void;
}

/** Picks the subject of one or several lectures: an existing one, a new one, none, or the detected one. */
export default function SubjectMenu({ target, subjects, overrides, onSetSubject, onClose }: Props) {
  const [draft, setDraft] = useState("");
  const ids = target.lectures.map((lecture) => lecture.id);
  const set = (subject: string | null) => onSetSubject(ids, subject);
  const allHave = (name: string) => ids.every((id) => subjects.byLecture.get(id) === name);

  const items: ContextMenuItem[] = [
    ...subjects.list.map(
      ({ name, lectures }): ContextMenuItem => ({
        icon: allHave(name) ? "check" : "tag",
        dot: allHave(name) ? undefined : subjects.colors.get(name),
        label: `${name} (${lectures})`,
        onSelect: () => set(name),
      }),
    ),
    ...(subjects.list.length > 0 ? ["separator" as const] : []),
    { icon: "close", label: t("Sin materia"), onSelect: ids.some((id) => subjects.byLecture.has(id)) ? () => set("") : undefined },
    ...(ids.some((id) => id in overrides)
      ? [{ icon: "search", label: t("Usar la materia detectada"), onSelect: () => set(null) } as const]
      : []),
  ];

  const form = (
    <form
      className="subject-menu__new"
      onSubmit={(event) => {
        event.preventDefault();
        if (draft.trim() === "") return;
        onClose();
        set(draft);
      }}
    >
      <input
        aria-label={t("Nueva materia")}
        placeholder={t("Nueva materia…")}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
    </form>
  );

  const label = target.lectures.length === 1 ? target.lectures[0].title : tn("{n} clases", target.lectures.length);
  return <ContextMenu at={target} label={t("Materia de {title}", { title: label })} items={items} footer={form} onClose={onClose} />;
}
