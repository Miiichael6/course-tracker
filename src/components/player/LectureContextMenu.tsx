import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDismiss } from "../../hooks/useDismiss";
import type { Lecture } from "../../types";
import Icon from "../Icon";

/** Gap kept between the menu and the window edges. */
const EDGE = 8;

export interface LectureMenuTarget {
  lecture: Lecture;
  /** Where the user right-clicked, in viewport coordinates. */
  x: number;
  y: number;
}

interface Props {
  target: LectureMenuTarget;
  onReveal: (path: string) => void;
  onClose: () => void;
}

/** Right-click menu of a lecture in the syllabus: show its file or its transcript in the file explorer. */
export default function LectureContextMenu({ target, onReveal, onClose }: Props) {
  const { lecture } = target;
  const menuRef = useRef<HTMLUListElement>(null);
  const [position, setPosition] = useState({ left: target.x, top: target.y });
  useDismiss(true, menuRef, onClose);

  // Opens at the cursor, moved back inside the window when it would overflow.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const { width, height } = menu.getBoundingClientRect();
    setPosition({
      left: Math.max(EDGE, Math.min(target.x, window.innerWidth - width - EDGE)),
      top: Math.max(EDGE, Math.min(target.y, window.innerHeight - height - EDGE)),
    });
    menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [target]);

  // While it is open the page doesn't scroll under it (wheel or touch), like a native menu.
  useEffect(() => {
    const blockScroll = (event: Event) => event.preventDefault();
    const options = { passive: false, capture: true };
    document.addEventListener("wheel", blockScroll, options);
    document.addEventListener("touchmove", blockScroll, options);
    return () => {
      document.removeEventListener("wheel", blockScroll, options);
      document.removeEventListener("touchmove", blockScroll, options);
    };
  }, []);

  // It points at a spot on screen, so moving or resizing the window (or scrolling with the keyboard) closes it.
  useEffect(() => {
    let unlistenMoved: (() => void) | null = null;
    let disposed = false;
    getCurrentWindow()
      .onMoved(() => onClose())
      .then((unlisten) => (disposed ? unlisten() : (unlistenMoved = unlisten)))
      .catch(() => {});

    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    document.addEventListener("scroll", onClose, true);
    return () => {
      disposed = true;
      unlistenMoved?.();
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
      document.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  const choose = useCallback(
    (path: string) => () => {
      onClose();
      onReveal(path);
    },
    [onClose, onReveal],
  );

  const several = lecture.subtitles.length > 1;

  return createPortal(
    <ul
      ref={menuRef}
      className="menu-list context-menu"
      role="menu"
      aria-label={`Opciones de ${lecture.title}`}
      style={position}
      onContextMenu={(event) => event.preventDefault()}
    >
      <li>
        <button role="menuitem" onClick={choose(lecture.path)}>
          <Icon name="folder" size={14} />
          <span>Mostrar en la carpeta</span>
        </button>
      </li>
      {lecture.subtitles.map((subtitle) => (
        <li key={subtitle.path}>
          <button role="menuitem" onClick={choose(subtitle.path)} title={subtitle.path}>
            <Icon name="file" size={14} />
            <span>Mostrar la transcripción{several ? ` (${subtitle.label})` : ""}</span>
          </button>
        </li>
      ))}
      {lecture.subtitles.length === 0 && (
        <li>
          <button role="menuitem" disabled>
            <Icon name="file" size={14} />
            <span>Sin transcripción</span>
          </button>
        </li>
      )}
    </ul>,
    document.body,
  );
}
