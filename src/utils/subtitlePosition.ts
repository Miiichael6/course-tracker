/** Center of the subtitle box, as fractions of the video's width and height. */
export interface SubtitlePosition {
  x: number;
  y: number;
}

export const DEFAULT_SUBTITLE_POSITION: SubtitlePosition = { x: 0.5, y: 0.85 };

/** Keeps the box's center this far from every edge so it can't be dragged out of sight. */
const EDGE_MARGIN = 0.05;

function clampFraction(value: number): number {
  return Math.min(1 - EDGE_MARGIN, Math.max(EDGE_MARGIN, value));
}

export function clampSubtitlePosition(position: SubtitlePosition): SubtitlePosition {
  return { x: clampFraction(position.x), y: clampFraction(position.y) };
}

/** Moves a position by a pointer delta in pixels over a stage of the given size. */
export function moveSubtitlePosition(
  start: SubtitlePosition,
  deltaPx: { x: number; y: number },
  stagePx: { width: number; height: number },
): SubtitlePosition {
  if (stagePx.width <= 0 || stagePx.height <= 0) return start;
  return clampSubtitlePosition({ x: start.x + deltaPx.x / stagePx.width, y: start.y + deltaPx.y / stagePx.height });
}

export function isSubtitlePosition(value: unknown): value is SubtitlePosition {
  const candidate = value as SubtitlePosition | null;
  return Number.isFinite(candidate?.x) && Number.isFinite(candidate?.y);
}
