import { useCallback, useState } from "react";
import { api } from "../api";

/** Opening files with the system and revealing them in the file explorer, with the last failure. */
export function useFileActions() {
  const [error, setError] = useState<string | null>(null);

  const report = useCallback((action: Promise<void>) => {
    setError(null);
    action.catch((e) => setError(String(e)));
  }, []);

  const openExternal = useCallback((path: string) => report(api.openExternal(path)), [report]);
  const revealInFolder = useCallback((path: string) => report(api.revealInFolder(path)), [report]);

  return { error, openExternal, revealInFolder };
}
