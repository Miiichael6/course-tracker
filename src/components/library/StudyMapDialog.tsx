import { useRef } from "react";
import { createPortal } from "react-dom";
import { useDismiss } from "../../hooks/useDismiss";
import { t } from "../../i18n";
import type { StudyDay } from "../../types";
import type { DailyGoal } from "../../utils/dailyGoal";
import type { DateKey } from "../../utils/localDate";
import Icon from "../Icon";
import StudyHeatmap from "./StudyHeatmap";

interface Props {
  log: StudyDay[];
  goal: DailyGoal;
  today: DateKey;
  onClose: () => void;
}

/** "Mapa de estudio" over the library; a click outside or Escape closes it. */
export default function StudyMapDialog({ log, goal, today, onClose }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  useDismiss(true, boxRef, onClose);

  // Portaled to <body>: the app bar's backdrop-filter (with a wallpaper) would
  // otherwise become the containing block of this fixed backdrop and clip it.
  return createPortal(
    <div className="modal-backdrop">
      <div className="study-map-dialog" role="dialog" aria-modal="true" aria-labelledby="study-map-title" ref={boxRef}>
        <header className="study-map-dialog__header">
          <h2 id="study-map-title">{t("Mapa de estudio")}</h2>
          <button className="icon-button" onClick={onClose} title={t("Cerrar")} autoFocus>
            <Icon name="close" size={18} />
          </button>
        </header>
        <StudyHeatmap log={log} goal={goal} today={today} />
      </div>
    </div>,
    document.body,
  );
}
