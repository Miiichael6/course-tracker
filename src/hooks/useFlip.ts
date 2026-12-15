import { useLayoutEffect, useRef } from "react";

const DURATION_MS = 280;
const EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";

type Rects = Map<string, DOMRect>;

/** Marked elements of the board by name: `data-flip` ones travel, `data-flip-box` ones only resize. */
function marked(board: HTMLElement, attribute: "data-flip" | "data-flip-box"): [string, HTMLElement][] {
  return Array.from(board.querySelectorAll<HTMLElement>(`[${attribute}]`), (element) => [
    `${attribute}:${element.getAttribute(attribute)}`,
    element,
  ]);
}

const differs = (a: number, b: number) => Math.abs(a - b) > 0.5;

/**
 * Animates a change of layout: call `capture` right before the state changes, and after the render
 * everything marked goes smoothly from where it was to its new place and size, even when React
 * mounted it again somewhere else.
 */
export function useFlip<T extends HTMLElement>() {
  const boardRef = useRef<T>(null);
  const before = useRef<Rects | null>(null);
  const running = useRef<Animation[]>([]);

  const capture = () => {
    const board = boardRef.current;
    if (!board || before.current) return;
    const elements = [...marked(board, "data-flip"), ...marked(board, "data-flip-box")];
    before.current = new Map(elements.map(([name, element]) => [name, element.getBoundingClientRect()]));
  };

  useLayoutEffect(() => {
    const old = before.current;
    const board = boardRef.current;
    before.current = null;
    if (!old || !board) return;
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const animate = (element: HTMLElement, keyframes: Keyframe[]) =>
      running.current.push(element.animate(keyframes, { duration: DURATION_MS, easing: EASING }));
    const measure = ([name, element]: [string, HTMLElement]) => {
      const from = old.get(name);
      return from ? [{ element, from, to: element.getBoundingClientRect() }] : [];
    };
    const items = marked(board, "data-flip");
    const resized = ({ from, to }: { from: DOMRect; to: DOMRect }) => differs(from.width, to.width) || differs(from.height, to.height);

    const allBoxes = marked(board, "data-flip-box").flatMap(measure);
    // When a gap changes line, resizing little by little would make the text wrap halfway through.
    const rewrapped = allBoxes.some(({ from, to }) => differs(from.left, to.left) && differs(from.top, to.top));
    const boxes = rewrapped ? [] : allBoxes.filter(resized);
    const resizedItems = items.flatMap(measure).filter(resized);
    for (const { element, from, to } of boxes) {
      animate(element, [
        { width: `${from.width}px`, height: `${from.height}px`, minHeight: 0 },
        { width: `${to.width}px`, height: `${to.height}px`, minHeight: 0 },
      ]);
    }
    // The margin makes up for the size, so the item takes its final space from the start.
    for (const { element, from, to } of resizedItems) {
      animate(element, [
        {
          width: `${from.width}px`,
          height: `${from.height}px`,
          minHeight: 0,
          marginRight: `${to.width - from.width}px`,
          marginBottom: `${to.height - from.height}px`,
        },
        { width: `${to.width}px`, height: `${to.height}px`, minHeight: 0, marginRight: 0, marginBottom: 0 },
      ]);
    }

    // Measured with the sizes back at their start, which is the layout the trip begins in.
    const moved = items.flatMap(measure).filter(({ from, to }) => differs(from.left, to.left) || differs(from.top, to.top));
    for (const { element, from, to } of moved) {
      animate(element, [
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, zIndex: 1 },
        { transform: "none", zIndex: 1 },
      ]);
    }
  });

  return { boardRef, capture };
}
