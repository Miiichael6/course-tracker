import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDismiss } from "../../hooks/useDismiss";
import Icon, { type IconName } from "../Icon";
import SubjectDot from "./SubjectDot";

/** Gap kept between the menu and the window edges. */
const EDGE = 8;

export interface MenuPoint {
  /** Where the menu opens, in viewport coordinates. */
  x: number;
  y: number;
  /** Bottom edge to use when it doesn't fit below `y`, so the menu never covers the button that opened it. */
  above?: number;
}

export type ContextMenuItem =
  | {
      icon: IconName;
      label: string;
      onSelect?: () => void;
      disabled?: boolean;
      title?: string;
      /** Color slot of a subject, shown as a dot instead of the icon. */
      dot?: number;
      /** Picture shown instead of the icon, such as the one of a program. */
      image?: string | null;
      /** Marks the option in use. */
      checked?: boolean;
      /** Turns red when pointed at: it removes something. */
      danger?: boolean;
    }
  | "separator";

interface Props {
  at: MenuPoint;
  label: string;
  items: ContextMenuItem[];
  /** Extra content under the items, such as a small form. */
  footer?: ReactNode;
  onClose: () => void;
}

/** A menu at the cursor or under a button; choosing an item closes it first. */
export default function ContextMenu({ at, label, items, footer, onClose }: Props) {
  const menuRef = useRef<HTMLUListElement>(null);
  const [position, setPosition] = useState({ left: at.x, top: at.y });
  useDismiss(true, menuRef, onClose);

  // Closing it gives the focus back to where it was, unless the user already moved it elsewhere.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const previous = document.activeElement;
    return () => {
      if (menu?.contains(document.activeElement) && previous instanceof HTMLElement) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  /** The arrows, Home and End move between the options, except while typing in the footer. */
  const moveFocus = (event: KeyboardEvent<HTMLUListElement>) => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const options = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)")];
    const current = options.indexOf(event.target);
    const last = options.length - 1;
    const next = {
      ArrowDown: current === last ? 0 : current + 1,
      ArrowUp: current <= 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    options[next]?.focus();
  };

  // Opens at the cursor, moved back inside the window when it would overflow.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    // Layout size: the opening animation scales the menu, and its bounding rect with it.
    const { offsetWidth: width, offsetHeight: height } = menu;
    const lowestTop = window.innerHeight - height - EDGE;
    const flips = at.above !== undefined && at.y > lowestTop && at.above - height >= EDGE;
    setPosition({
      left: Math.max(EDGE, Math.min(at.x, window.innerWidth - width - EDGE)),
      top: flips ? at.above! - height : Math.max(EDGE, Math.min(at.y, lowestTop)),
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
      onKeyDown={moveFocus}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item, index) =>
        item === "separator" ? (
          <li key={`separator-${index}`} role="separator" className="context-menu__separator" />
        ) : (
          <li key={`${index}-${item.label}`}>
            <button
              role="menuitem"
              className={item.danger ? "is-danger" : undefined}
              disabled={item.disabled || !item.onSelect}
              title={item.title}
              aria-current={item.checked || undefined}
              onClick={() => {
                onClose();
                item.onSelect?.();
              }}
            >
              {item.image ? (
                <img className="context-menu__image" src={item.image} alt="" />
              ) : item.dot === undefined ? (
                <Icon name={item.icon} size={14} />
              ) : (
                <SubjectDot color={item.dot} />
              )}
              <span>{item.label}</span>
              {item.checked && <Icon name="check" size={14} className="context-menu__check" />}
            </button>
          </li>
        ),
      )}
      {footer && <li className="context-menu__footer">{footer}</li>}
    </ul>,
    document.body,
  );
}
