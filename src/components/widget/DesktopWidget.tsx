import { getCurrentWindow } from "@tauri-apps/api/window";
import type { PointerEvent } from "react";
import { api } from "../../api";
import { useContinueTarget } from "../../hooks/useContinueTarget";
import { useSharedAccent } from "../../hooks/useSharedAccent";
import { useWidgetData } from "../../hooks/useWidgetData";
import { useWidgetPosition } from "../../hooks/useWidgetPosition";
import { t } from "../../i18n";
import Icon from "../Icon";
import WidgetContinue from "./WidgetContinue";
import WidgetGoal from "./WidgetGoal";

const PRIMARY_BUTTON = 0;

/** Anywhere on the card but its buttons drags the widget around the desktop. */
function startDrag(event: PointerEvent<HTMLElement>) {
  if (event.button !== PRIMARY_BUTTON || (event.target as HTMLElement).closest("button")) return;
  getCurrentWindow()
    .startDragging()
    .catch(() => {});
}

// Best effort: if a call fails, the click just does nothing.
const continueStudying = () => api.continueStudying().catch(() => {});
const hideWidget = () => api.hideWidget().catch(() => {});

/** The desktop widget: streak, today's goal and the lecture to continue, in its own window. */
export default function DesktopWidget() {
  useSharedAccent();
  useWidgetPosition();
  const { summary, latest, version } = useWidgetData();
  const target = useContinueTarget(latest, version);

  return (
    <main className="widget" onPointerDown={startDrag} aria-label={t("Widget de estudio")}>
      <button className="icon-button widget__close" onClick={hideWidget} title={t("Ocultar widget")}>
        <Icon name="close" size={14} />
      </button>
      {summary && <WidgetGoal summary={summary} />}
      <WidgetContinue target={target} onContinue={continueStudying} />
    </main>
  );
}
