import { t } from "../../i18n";
import type { Lecture, Section } from "../../types";
import { SHORTCUT_HINTS } from "../../utils/shortcuts";
import Icon from "../Icon";

interface Props {
  lecture: Lecture;
  section: Section;
  completed: boolean;
  isMedia: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  autoplay: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggleComplete: () => void;
  onAutoplayChange: (autoplay: boolean) => void;
  onOpenExternally: () => void;
}

export default function LectureToolbar({
  lecture,
  section,
  completed,
  isMedia,
  hasPrevious,
  hasNext,
  autoplay,
  onPrevious,
  onNext,
  onToggleComplete,
  onAutoplayChange,
  onOpenExternally,
}: Props) {
  return (
    <div className="lecture-toolbar">
      <div className="lecture-toolbar__heading">
        <p className="muted">
          {t("Sección {n}: {title}", { n: section.index, title: section.title })}
        </p>
        <h2>
          {lecture.index}. {lecture.title}
        </h2>
      </div>

      <div className="lecture-toolbar__actions">
        <button className="button button--ghost" onClick={onPrevious} disabled={!hasPrevious} title={t("Clase anterior ({shortcut})", { shortcut: SHORTCUT_HINTS.previous() })}>
          <Icon name="back" /> {t("Anterior")}
        </button>
        <button className="button button--ghost" onClick={onNext} disabled={!hasNext} title={t("Clase siguiente ({shortcut})", { shortcut: SHORTCUT_HINTS.next() })}>
          {t("Siguiente")} <Icon name="forward" />
        </button>
        <button
          className={`button button--ghost ${completed ? "is-done" : ""}`}
          onClick={onToggleComplete}
          aria-pressed={completed}
        >
          <Icon name="check" /> {completed ? t("Completada") : t("Marcar completada")}
        </button>
        {isMedia && (
          <button className="icon-button" onClick={onOpenExternally} title={t("Abrir con el reproductor del sistema")}>
            <Icon name="external" />
          </button>
        )}
        <label className="switch" title={t("Pasar sola a la siguiente clase al terminar")}>
          <input type="checkbox" checked={autoplay} onChange={(event) => onAutoplayChange(event.target.checked)} />
          <span className="switch__track" />
          {t("Reproducción automática")}
        </label>
      </div>
    </div>
  );
}
