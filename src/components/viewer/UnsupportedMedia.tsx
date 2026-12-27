import { useState } from "react";
import { api } from "../../api";
import { t } from "../../i18n";
import type { Lecture } from "../../types";
import Icon from "../Icon";

/** Shown over the player when the webview can't decode the file (avi, some mkv...). */
export default function UnsupportedMedia({ lecture }: { lecture: Lecture }) {
  const [error, setError] = useState<string | null>(null);

  const openExternally = () => api.openExternal(lecture.path).catch((e) => setError(String(e)));

  return (
    <div className="unsupported-media" role="alert">
      <Icon name="alert" size={32} />
      <strong>{t("No se puede reproducir este archivo aquí")}</strong>
      <span>{t("El formato .{ext} no es compatible con el reproductor de la app.", { ext: lecture.ext })}</span>
      <button className="button" onClick={openExternally}>
        <Icon name="external" /> {t("Abrir con el reproductor del sistema")}
      </button>
      {error && <span className="unsupported-media__error">{error}</span>}
    </div>
  );
}
