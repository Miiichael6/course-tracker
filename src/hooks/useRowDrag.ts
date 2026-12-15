import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";

/** Pointer travel, in px, that tells a drag from a click. */
const DRAG_THRESHOLD = 5;
const SETTLE_MS = 160;

interface Slot {
  top: number;
  height: number;
}

interface Press {
  /** Pointer position within the list, so scrolling mid-drag doesn't throw it off. */
  y: number;
  list: HTMLElement;
  slots: Slot[];
  /** Position the row would take if let go now. */
  to: number;
  /** How far the row is from its place. */
  dy: number;
}

/** Moments of a drag: the row is picked up, goes past another one and is let go. */
export type RowDragStep = "grab" | "pass" | "drop";

interface RowDrag {
  from: number;
  to: number;
  dy: number;
  /** Space the dragged row leaves, which the others move by. */
  height: number;
}

/** Position the dragged row takes: it passes a row once its leading edge crosses that row's middle. */
function targetOf(slots: Slot[], from: number, dy: number): number {
  const top = slots[from].top + dy;
  const bottom = top + slots[from].height;
  const middle = (slot: Slot) => slot.top + slot.height / 2;
  if (dy < 0) {
    const passed = slots.findIndex((slot, index) => index < from && top < middle(slot));
    return passed === -1 ? from : passed;
  }
  return slots.reduce((to, slot, index) => (index > from && bottom > middle(slot) ? index : to), from);
}

/** How far a row that isn't being dragged moves to fill the gap. */
function shiftOf(position: number, { from, to, height }: RowDrag): number {
  if (position > from && position <= to) return -height;
  if (position < from && position >= to) return height;
  return 0;
}

/**
 * Reorders the rows of a vertical list by dragging, with pointer events (see `usePointerDrag`). The
 * row only moves up and down, within the list, and the others make room for it as it goes. Each row
 * must be the only child of its list item.
 */
export function useRowDrag(
  onMove: (from: number, to: number) => void,
  disabled = false,
  onStep?: (step: RowDragStep) => void,
) {
  const [drag, setDrag] = useState<RowDrag | null>(null);
  const press = useRef<Press | null>(null);
  const dragged = useRef(false);

  const finish = () => {
    press.current = null;
    setDrag(null);
  };

  const styleOf = (position: number): CSSProperties | undefined => {
    if (!drag) return undefined;
    const y = position === drag.from ? drag.dy : shiftOf(position, drag);
    return y ? { transform: `translateY(${y}px)` } : undefined;
  };

  const follow = (position: number, event: PointerEvent<HTMLElement>) => {
    if (!press.current) return;
    const { y, list, slots } = press.current;
    const travel = event.clientY - list.getBoundingClientRect().top - y;
    if (!dragged.current && Math.abs(travel) < DRAG_THRESHOLD) return;
    if (!dragged.current) {
      event.currentTarget.setPointerCapture(event.pointerId);
      onStep?.("grab");
    }
    dragged.current = true;

    const { top, height } = slots[position];
    const last = slots[slots.length - 1];
    const dy = Math.min(Math.max(travel, -top), last.top + last.height - top - height);
    const to = targetOf(slots, position, dy);
    if (to !== press.current.to) onStep?.("pass");
    press.current.to = to;
    press.current.dy = dy;
    setDrag({ from: position, to, dy, height });
  };

  const rowProps = (position: number) => ({
    style: styleOf(position),
    "data-dragging": drag?.from === position || undefined,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      const list = event.currentTarget.parentElement?.parentElement;
      if (disabled || event.button !== 0 || !list) return;
      const listTop = list.getBoundingClientRect().top;
      const slots = Array.from(list.children, (child) => {
        const { top, height } = child.getBoundingClientRect();
        return { top: top - listTop, height };
      });
      press.current = { y: event.clientY - listTop, list, slots, to: position, dy: 0 };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => follow(position, event),
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      // Read from the ref: after a fast pull, the state of the last move may not have rendered yet.
      if (dragged.current && press.current) {
        const { slots, to, dy } = press.current;
        const from = position;
        const { height } = slots[from];
        const landed = to > from ? slots[to].top + slots[to].height - height : slots[to].top;
        const settles = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (settles) {
          event.currentTarget.animate(
            [{ transform: `translateY(${slots[from].top + dy - landed}px)` }, { transform: "none" }],
            { duration: SETTLE_MS, easing: "ease-out" },
          );
        }
        onStep?.("drop");
        if (to !== from) onMove(from, to);
      }
      finish();
    },
    onPointerCancel: finish,
    // A fast pull leaves the row in its first move: the drag starts here. Under the threshold, the press is over.
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (!dragged.current) follow(position, event);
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

  /** Position a row shows while another one is being dragged past it. */
  const positionOf = (position: number) => {
    if (!drag) return position;
    return position === drag.from ? drag.to : position + Math.sign(shiftOf(position, drag));
  };

  return { rowProps, positionOf, dragging: drag !== null };
}
