import { useDialogSize } from "../../hooks/useDialogSize";
import { t } from "../../i18n";
import Icon from "../Icon";

/** Switches the review dialogs between medium and full size. */
export default function DialogSizeToggle() {
  const { enabled: full, toggle } = useDialogSize();
  return (
    <button
      className="icon-button"
      onClick={toggle}
      aria-label={t("Pantalla completa")}
      aria-pressed={full}
      title={full ? t("Tamaño mediano") : t("Pantalla completa")}
    >
      <Icon name={full ? "shrink" : "expand"} size={18} />
    </button>
  );
}
