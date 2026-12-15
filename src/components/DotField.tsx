import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../utils/motion";

const SPACING = 14;
const DOT = 1.5;
/** How far from the pointer the dots react, and how far the closest ones are pushed away (px). */
const REACH = 130;
const PUSH = 9;
/** How far the light around the pointer gets (px). */
const LIGHT = 230;
/** Share of the remaining distance covered each frame: the light trails slightly behind the pointer. */
const FOLLOW = 0.2;
const FADE = 0.12;

/** Pixels a frame may touch around the pointer: the light, plus the dots pushed at its edge. */
const DIRTY = LIGHT + SPACING;

/**
 * Dotted background of the library. Around the pointer the dots spread apart and take the accent
 * color under a soft light. Only the area near the pointer is repainted, and nothing runs while it
 * rests. With reduced motion it is just the dots.
 */
export default function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const light = { x: 0, y: 0, strength: 0 };
    const pointer = { x: 0, y: 0, inside: false };
    let frame = 0;

    const paint = (left: number, top: number, right: number, bottom: number) => {
      const styles = getComputedStyle(canvas);
      const accent = styles.getPropertyValue("--accent").trim();
      const ink = styles.getPropertyValue("--accent-ink").trim();
      const glow = Number(styles.getPropertyValue("--dot-glow"));
      context.save();
      context.beginPath();
      context.rect(left, top, right - left, bottom - top);
      context.clip();
      context.clearRect(left, top, right - left, bottom - top);

      if (light.strength > 0) {
        const gradient = context.createRadialGradient(light.x, light.y, 0, light.x, light.y, LIGHT);
        gradient.addColorStop(0, accent);
        gradient.addColorStop(0.4, `rgb(from ${accent} r g b / 0.38)`);
        // Same color at zero alpha: "transparent" is black and would leave a gray ring.
        gradient.addColorStop(1, `rgb(from ${accent} r g b / 0)`);
        context.globalAlpha = glow * light.strength;
        context.fillStyle = gradient;
        context.fillRect(left, top, right - left, bottom - top);
      }

      // Plain dots first, all in one color; the ones near the pointer wait for the accent.
      const lit: [x: number, y: number, closeness: number][] = [];
      context.globalAlpha = 1;
      context.fillStyle = styles.color;
      // A dot outside the area can be pushed into it, so the sweep starts one step before.
      const firstColumn = Math.max(0, Math.floor(left / SPACING) - 1);
      const firstRow = Math.max(0, Math.floor(top / SPACING) - 1);
      for (let row = firstRow; row * SPACING <= bottom + SPACING; row++) {
        for (let column = firstColumn; column * SPACING <= right + SPACING; column++) {
          const x = column * SPACING + SPACING / 2;
          const y = row * SPACING + SPACING / 2;
          const dx = x - light.x;
          const dy = y - light.y;
          const distance = Math.hypot(dx, dy);
          if (light.strength > 0 && distance < REACH) {
            const closeness = (1 - distance / REACH) * light.strength;
            const push = (PUSH * closeness) / (distance || 1);
            lit.push([x + dx * push, y + dy * push, closeness]);
          } else {
            context.fillRect(x, y, DOT, DOT);
          }
        }
      }
      for (const [x, y, closeness] of lit) {
        const size = DOT + closeness;
        context.globalAlpha = 1 - closeness;
        context.fillStyle = styles.color;
        context.fillRect(x, y, size, size);
        context.globalAlpha = closeness;
        context.fillStyle = ink;
        context.fillRect(x, y, size, size);
      }
      context.restore();
    };

    const paintAll = () => paint(0, 0, window.innerWidth, window.innerHeight);

    const resize = () => {
      const ratio = window.devicePixelRatio;
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintAll();
    };

    const step = () => {
      const previous = { x: light.x, y: light.y };
      const target = pointer.inside ? 1 : 0;
      light.x += (pointer.x - light.x) * FOLLOW;
      light.y += (pointer.y - light.y) * FOLLOW;
      light.strength += (target - light.strength) * FADE;

      const settled =
        Math.abs(target - light.strength) < 0.01 && Math.hypot(pointer.x - light.x, pointer.y - light.y) < 0.2;
      if (settled) light.strength = target;

      paint(
        Math.floor(Math.min(previous.x, light.x) - DIRTY),
        Math.floor(Math.min(previous.y, light.y) - DIRTY),
        Math.ceil(Math.max(previous.x, light.x) + DIRTY),
        Math.ceil(Math.max(previous.y, light.y) + DIRTY),
      );
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    const follow = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      // Coming back, the light turns on where the pointer is instead of flying in from where it left.
      if (light.strength === 0) {
        light.x = pointer.x;
        light.y = pointer.y;
      }
      pointer.inside = true;
      wake();
    };
    const leave = () => {
      pointer.inside = false;
      wake();
    };

    resize();
    window.addEventListener("resize", resize);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", paintAll);
    if (!prefersReducedMotion()) {
      window.addEventListener("pointermove", follow);
      document.documentElement.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      scheme.removeEventListener("change", paintAll);
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={canvasRef} className="dot-field" aria-hidden="true" />;
}
