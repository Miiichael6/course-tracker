import { t, tn } from "../../i18n";
import { percent } from "../../utils/format";
import { SHORTCUT_HINTS } from "../../utils/shortcuts";
import Icon from "../Icon";
import WindowControls from "../window/WindowControls";

interface Props {
  title: string;
  completed: number;
  total: number;
  sidebarOpen: boolean;
  /** The user turned the lights off around the lecture. */
  lightsOff: boolean;
  onBack: () => void;
  onToggleSidebar: () => void;
  onToggleLights: () => void;
}

export default function TopBar({
  title,
  completed,
  total,
  sidebarOpen,
  lightsOff,
  onBack,
  onToggleSidebar,
  onToggleLights,
}: Props) {
  const done = percent(completed, total);
  const lightsLabel = `${lightsOff ? t("Encender las luces") : t("Apagar las luces")} (${SHORTCUT_HINTS.toggleLights()})`;

  return (
    <header className="topbar" data-tauri-drag-region>
      <button className="topbar__button" onClick={onBack} title={t("Volver a la biblioteca")}>
        <Icon name="back" />
      </button>
      <h1 className="topbar__title" title={title} data-tauri-drag-region>
        {title}
      </h1>

      <div className="topbar__progress" data-tauri-drag-region aria-label={t("{percent} % completado", { percent: done })}>
        <div className="topbar__ring" style={{ "--done": `${done}%` } as React.CSSProperties}>
          <Icon name="check" size={12} />
        </div>
        <span data-tauri-drag-region>
          {tn("{done} de {n} clases · {percent} %", total, { done: completed, percent: done })}
        </span>
      </div>

      <button
        className={`topbar__button topbar__lights ${lightsOff ? "topbar__button--active" : ""}`}
        onClick={onToggleLights}
        aria-pressed={lightsOff}
        aria-label={lightsLabel}
        title={lightsLabel}
      >
        <Icon name="bulb" />
      </button>

      <button
        className={`topbar__button ${sidebarOpen ? "topbar__button--active" : ""}`}
        onClick={onToggleSidebar}
        title={`${sidebarOpen ? t("Ocultar el contenido del curso") : t("Mostrar el contenido del curso")} (${SHORTCUT_HINTS.toggleSidebar()})`}
      >
        <Icon name="sidebar" />
      </button>

      <WindowControls />
    </header>
  );
}
