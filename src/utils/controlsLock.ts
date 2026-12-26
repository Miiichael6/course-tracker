/** Keeps the player's controls on screen until the returned function is called. */
type ControlsLock = () => () => void;

/** Selector for Video.js's `usePlayer`. */
export const selectControlsLock = (state: object) =>
  (state as { requestControlsLock?: ControlsLock }).requestControlsLock;
