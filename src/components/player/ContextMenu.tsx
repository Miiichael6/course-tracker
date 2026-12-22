import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDismiss } from "../../hooks/useDismiss";
import Icon, { type IconName } from "../Icon";
import SubjectDot from "./SubjectDot";

/** Gap kept between the menu and the window edges. */
const EDGE = 8;

export interface MenuPoint {
  /** Where the user right-clicked, in viewport coordinates. */
  x: number;
  y: number;
}

export type ContextMenuItem =
  | { icon: IconName; label: string; onSelect?: () => void; disabled?: boolean; title?: string; /** Color slot of a subject, shown as a dot instead of the icon. */ dot?: number }
  | "separator";

interface Props {
  at: MenuPoint;
  label: string;
  items: ContextMenuItem[];
  /** Extra content under the items, such as a small form. */
  footer?: ReactNode;
  onClose: () => void;
}

/** A right-click menu at the cursor; choosing an item closes it first. */
export default function ContextMenu({ at, label, items, footer, onClose }: Props) {
  const menuRef = useRef<HTMLUListElement>(null);
  const [position, setPosition] = useState({ left: at.x, top: at.y });
  useDismiss(true, menuRef, onClose);

  // Opens at the cursor, moved back inside the window when it would overflow.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    // Layout size: the opening animation scales the menu, and its bounding rect with it.
    const { offsetWidth: width, offsetHeight: height } = menu;
    setPosition({
      left: Math.max(EDGE, Math.min(at.x, window.innerWidth - width - EDGE)),
      top: Math.max(EDGE, Math.min(at.y, window.innerHeight - height - EDGE)),
    });
    menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [at]);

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

    // Typing past the end of a field in the menu scrolls the field itself: that isn't the page moving.
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) return;
      onClose();
    };

    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      disposed = true;
      unlistenMoved?.();
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [onClose]);

  return createPortal(
    <ul
      ref={menuRef}
      className="menu-list context-menu"
      role="menu"
      aria-label={label}
      style={position}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item, index) =>
        item === "separator" ? (
          <li key={`separator-${index}`} role="separator" className="context-menu__separator" />
        ) : (
          <li key={`${index}-${item.label}`}>
            <button
              role="menuitem"
              disabled={item.disabled || !item.onSelect}
              title={item.title}
              onClick={() => {
                onClose();
                item.onSelect?.();
              }}
            >
              {item.dot === undefined ? <Icon name={item.icon} size={14} /> : <SubjectDot color={item.dot} />}
              <span>{item.label}</span>
            </button>
          </li>
        ),
      )}
      {footer && <li className="context-menu__footer">{footer}</li>}
    </ul>,
    document.body,
  );
}
