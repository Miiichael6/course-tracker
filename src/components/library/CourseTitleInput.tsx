import { useRef, useState } from "react";

const MAX_LENGTH = 120;

interface Props {
  title: string;
  onSave: (title: string) => void;
  onClose: () => void;
}

/** Edits a course's name in its card: Enter or leaving the field saves, Escape cancels. */
export default function CourseTitleInput({ title, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(title);
  // Closing the field can blur it too, which must not save a second time or after Escape.
  const finished = useRef(false);

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const name = draft.trim();
    if (save && name !== "" && name !== title) onSave(name);
    onClose();
  };

  return (
    <input
      className="course-card__title-input"
      aria-label="Nombre del curso"
      autoFocus
      maxLength={MAX_LENGTH}
      value={draft}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish(true);
        if (event.key === "Escape") finish(false);
      }}
    />
  );
}
