import { useEffect, useState, type ComponentProps } from "react";
import { t } from "../../i18n";
import Icon from "../Icon";
import Sidebar from "./Sidebar";

type Props = Omit<ComponentProps<typeof Sidebar>, "onClose">;

/**
 * Theater mode's corner button over the video: it shows with the player controls (or while hovered)
 * and opens the course content as a floating panel on top of the video.
 */
export default function TheaterCoursePanel(sidebarProps: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const label = open ? t("Ocultar el contenido del curso") : t("Mostrar el contenido del curso");

  return (
    <div className={`theater-panel ${open ? "theater-panel--open" : ""}`}>
      <button
        type="button"
        className="theater-panel__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={label}
        title={label}
      >
        <Icon name="sidebar" size={18} />
      </button>
      {open && (
        <div className="theater-panel__window">
          <Sidebar {...sidebarProps} onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
