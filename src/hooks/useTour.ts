import { useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { loadTourSeen, saveTourSeen } from "../utils/preferences";
import { startTour, type TourId } from "../utils/tour";

/** Lets the library finish appearing before pointing at it. */
const START_DELAY_MS = 700;

/**
 * Shows `tour` by itself the first time it applies; `null` while none does, which also closes the one on
 * screen. `prepare` leaves in view what the steps point at. Returns the function that shows it again.
 */
export function useTour(tour: TourId | null, prepare: () => void): () => void {
  const closeRef = useRef<(() => void) | null>(null);
  const prepareRef = useRef(prepare);
  prepareRef.current = prepare;

  const show = useCallback(() => {
    if (!tour) return;
    closeRef.current?.();
    flushSync(() => prepareRef.current());
    closeRef.current = startTour(tour, () => {
      closeRef.current = null;
      saveTourSeen(tour);
    });
  }, [tour]);

  useEffect(() => {
    if (!tour) return;
    const timer = loadTourSeen(tour) ? undefined : setTimeout(() => !closeRef.current && show(), START_DELAY_MS);
    return () => {
      clearTimeout(timer);
      closeRef.current?.();
      closeRef.current = null;
    };
  }, [tour, show]);

  return show;
}
