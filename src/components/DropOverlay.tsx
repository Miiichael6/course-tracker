import { t } from "../i18n";
import Icon from "./Icon";

export default function DropOverlay() {
  return (
    <div className="drop-overlay">
      <div className="drop-overlay__box">
        <Icon name="upload" size={40} />
        <p>{t("Suelta la carpeta del curso para abrirlo")}</p>
      </div>
    </div>
  );
}
