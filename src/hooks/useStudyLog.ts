import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { StudyDay } from "../types";

/** The study log, loaded on mount (the library remounts on return from a course); `reload` reads it again. */
export function useStudyLog() {
  const [log, setLog] = useState<StudyDay[]>([]);
  const [loaded, setLoaded] = useState(false);
  const active = useRef(true);

  const reload = useCallback(() => {
    api
      .getStudyLog()
      .then((latest) => {
        if (!active.current) return;
        setLog(latest);
        setLoaded(true);
      })
      // Without the log the goal just shows nothing studied yet.
      .catch(() => {});
  }, []);

  useEffect(() => {
    active.current = true;
    reload();
    return () => {
      active.current = false;
    };
  }, [reload]);

  return { log, loaded, reload };
}
