import { useEffect, useState } from "react";
import { api } from "../api";
import type { StudyDay } from "../types";

/** The study log, loaded when the component mounts (the library remounts on return from a course). */
export function useStudyLog(): StudyDay[] {
  const [log, setLog] = useState<StudyDay[]>([]);

  useEffect(() => {
    let active = true;
    // Without the log the goal just shows nothing studied yet.
    api.getStudyLog().then((loaded) => active && setLog(loaded)).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return log;
}
