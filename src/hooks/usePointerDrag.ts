import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

/** Pointer travel, in px, that tells a drag from a click. */
const DRAG_THRESHOLD = 5;

interface Drag {
  id: string;
  /** Drop zone under the pointer. */
  over: string | null;
  /** Width of the dragged element, for its zone to fit it. */
  width: number;
}

interface Press {
  element: HTMLElement;
  /** Where the pointer and the element's corner were. */
  x: number;
  y: number;
  left: number;
  top: number;
  /** Pointer travel since then. */
  dx: number;
  dy: number;
  /** Current zone, with the area it had when the pointer came in. */
  zone: { id: string; area: DOMRect } | null;
}

interface Options {
  onDrop: (id: string, zone: string) => void;
  /** Called when a drag ends, with the zone it's dropped on if any, and the element still where it was let go. */
  onRelease: (zone: string | null) => void;
  onGrab?: () => void;
  /** Called when the dragged element comes over another zone. */
  onEnter?: () => void;
  disabled: boolean;
}

/**
 * The zone under the pointer, looking through the element being dragged. A zone that resizes when
 * entered is kept while the pointer is within its original area; otherwise it would flicker.
 */
function findZone({ zone, element }: Press, x: number, y: number): Press["zone"] {
  if (zone && x >= zone.area.left && x <= zone.area.right && y >= zone.area.top && y <= zone.area.bottom) return zone;
  const below = document.elementsFromPoint(x, y).find((candidate) => !element.contains(candidate));
  const found = below?.closest<HTMLElement>("[data-drop-zone]");
  const id = found?.dataset.dropZone;
  if (!found || id === undefined) return null;
  return id === zone?.id ? zone : { id, area: found.getBoundingClientRect() };
}

/**
 * Dragging with pointer events. HTML5 drag and drop doesn't reach the page in Tauri on Windows: the
 * window takes it to receive folders. Zones are marked with `data-drop-zone="<id>"`.
 */
export function usePointerDrag({ onDrop, onRelease, onGrab, onEnter, disabled }: Options) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const press = useRef<Press | null>(null);
  const dragged = useRef(false);

  /** Keeps the element under the pointer on every frame, even if the layout moves beneath it. */
  const stickToPointer = (held: Press) => {
    let x = 0;
    let y = 0;
    const frame = () => {
      if (press.current !== held || !held.element.isConnected) return;
      const { left, top } = held.element.getBoundingClientRect();
      x += held.left + held.dx - left;
      y += held.top + held.dy - top;
      held.element.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(frame);
    };
    frame();
  };

  const follow = (id: string, event: PointerEvent<HTMLElement>) => {
    const held = press.current;
    if (!held) return;
    held.dx = event.clientX - held.x;
    held.dy = event.clientY - held.y;
    const starts = !dragged.current;
    if (starts) {
      if (Math.hypot(held.dx, held.dy) < DRAG_THRESHOLD) return;
      dragged.current = true;
      held.element.setPointerCapture(event.pointerId);
      // It may be grabbed while still on its way to its place.
      held.element.getAnimations().forEach((animation) => animation.cancel());
      stickToPointer(held);
    }
    const before = held.zone?.id;
    held.zone = findZone(held, event.clientX, event.clientY);
    const over = held.zone?.id ?? null;
    // The zone it starts on isn't entered.
    if (starts) onGrab?.();
    else if (over !== null && over !== before) onEnter?.();
    const width = held.element.offsetWidth;
    setDrag((current) => (current?.id === id && current.over === over ? current : { id, over, width }));
  };

  const release = (zone: string | null) => {
    const held = press.current;
    press.current = null;
    if (!held || !dragged.current) return;
    onRelease(zone);
    held.element.style.transform = "";
    setDrag(null);
  };

  const dragProps = (id: string) => ({
    "data-dragging": drag?.id === id || undefined,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (disabled || event.button !== 0) return;
      const element = event.currentTarget;
      const { left, top } = element.getBoundingClientRect();
      press.current = { element, x: event.clientX, y: event.clientY, left, top, dx: 0, dy: 0, zone: null };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => follow(id, event),
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const held = press.current;
      const zone = held && dragged.current ? findZone(held, event.clientX, event.clientY) : null;
      release(zone?.id ?? null);
      if (zone) onDrop(id, zone.id);
    },
    onPointerCancel: () => release(null),
    // A fast pull leaves the element in its first move: the drag starts here. Under the threshold, the press is over.
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (!dragged.current) follow(id, event);
      if (!dragged.current) press.current = null;
    },
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      // The click that ends a drag isn't a click; keyboard clicks (detail 0) always are.
      if (!dragged.current || event.detail === 0) return;
      dragged.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });

  return { dragProps, over: drag?.over ?? null, dragWidth: drag?.width ?? null };
}
