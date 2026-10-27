export const DEFAULT_SIDEBAR_WIDTH = 380;
export const MIN_SIDEBAR_WIDTH = 280;
const MAX_SIDEBAR_WIDTH = 720;
/** Room always left to the viewer next to the syllabus. */
const MIN_CONTENT_WIDTH = 480;
/** Pixels an arrow key moves the edge. */
export const SIDEBAR_KEY_STEP = 20;

/** Width the syllabus can take in a window this wide. */
export function clampSidebarWidth(width: number, windowWidth: number): number {
  const max = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, windowWidth - MIN_CONTENT_WIDTH));
  return Math.round(Math.min(max, Math.max(MIN_SIDEBAR_WIDTH, width)));
}

/** The syllabus is on the right: dragging its edge to the left (negative delta) widens it. */
export function resizeSidebar(startWidth: number, deltaX: number, windowWidth: number): number {
  return clampSidebarWidth(startWidth - deltaX, windowWidth);
}
