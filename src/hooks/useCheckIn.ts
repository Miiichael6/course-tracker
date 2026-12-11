import { useCallback, useRef, useState } from "react";

const MS_PER_MINUTE = 60_000;

/** "Solo N minutos": once `minutes` of study add up, `due` asks whether to go on (only once). */
export function useCheckIn(minutes: number | undefined) {
  const studiedMs = useRef(0);
  const asked = useRef(false);
  const [due, setDue] = useState(false);

  const addStudied = useCallback(
    (ms: number) => {
      if (!minutes || asked.current) return;
      studiedMs.current += ms;
      if (studiedMs.current < minutes * MS_PER_MINUTE) return;
      asked.current = true;
      setDue(true);
    },
    [minutes],
  );

  const dismiss = useCallback(() => setDue(false), []);

  return { due, addStudied, dismiss };
}
