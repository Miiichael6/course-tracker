import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { t } from "../../i18n";
import {
  DEFAULT_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH,
  SIDEBAR_KEY_STEP,
  clampSidebarWidth,
  resizeSidebar,
} from "../../utils/sidebarWidth";

interface Props {
  width: number;
  /** Every step of a drag. */
  onResize: (width: number) => void;
  /** The width the user settled on (end of a drag, a key, a double click). */
  onCommit: (width: number) => void;
}

/** Draggable left edge of "Contenido del curso"; arrows also move it and double click resets it. */
export default function SidebarResizer({ width, onResize, onCommit }: Props) {
  const drag = useRef<{ pointerX: number; start: number } | null>(null);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // The window may have shrunk since the width was set: start from what is on screen.
    drag.current = { pointerX: event.clientX, start: clampSidebarWidth(width, window.innerWidth) };
    document.body.classList.add("is-resizing");
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    onResize(resizeSidebar(drag.current.start, event.clientX - drag.current.pointerX, window.innerWidth));
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    document.body.classList.remove("is-resizing");
    onCommit(width);
  };

  const resizeWithKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = { ArrowLeft: -SIDEBAR_KEY_STEP, ArrowRight: SIDEBAR_KEY_STEP }[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    onCommit(resizeSidebar(width, delta, window.innerWidth));
  };

  return (
    <div
      className="sidebar-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label={t("Ancho del contenido del curso")}
      aria-valuenow={width}
      aria-valuemin={MIN_SIDEBAR_WIDTH}
      tabIndex={0}
      title={t("Arrastra para cambiar el ancho · doble clic para restablecerlo")}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={resizeWithKeys}
      onDoubleClick={() => onCommit(clampSidebarWidth(DEFAULT_SIDEBAR_WIDTH, window.innerWidth))}
    />
  );
}
