import { useRef, useState } from "react";
import { t } from "../../i18n";

const MAX_LENGTH = 120;

interface Props {
  title: string;
  onSave: (title: string) => void;
  onClose: () => void;
}

/** Edits a course's name in its card, wrapping like the title it replaces: Enter or leaving the field saves, Escape cancels. */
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
    <textarea
      rows={1}
      className="course-card__title-input"
      aria-label={t("Nombre del curso")}
      autoFocus
      maxLength={MAX_LENGTH}
      value={draft}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value.replace(/\s*\n\s*/g, " "))}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        }
        if (event.key === "Escape") finish(false);
      }}
    />
  );
}
