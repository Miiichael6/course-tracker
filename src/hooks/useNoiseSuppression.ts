import { useEffect, useState } from "react";
import { isNoiseSuppressionSupported } from "../audio/rnnoise";
import { loadNoiseSuppression, saveNoiseSuppression } from "../utils/preferences";
import { createSwitchStore } from "./createSwitchStore";

const useNoiseSuppressionChoice = createSwitchStore(loadNoiseSuppression, saveNoiseSuppression);

/** Known once RNNoise has been fetched; shared so later players don't wait for it again. */
let supported: boolean | null = null;

function useNoiseSuppressionSupport(): boolean {
  const [known, setKnown] = useState(supported);
  useEffect(() => {
    if (known !== null) return;
    let live = true;
    void isNoiseSuppressionSupported().then((result) => {
      supported = result;
      if (live) setKnown(result);
    });
    return () => {
      live = false;
    };
  }, [known]);
  return known === true;
}

/**
 * "Quitar ruido" on or off. `available` is false while RNNoise loads and for good if it can't:
 * then the option isn't offered and `active` stays off, whatever was remembered.
 */
export function useNoiseSuppression() {
  const { enabled, toggle } = useNoiseSuppressionChoice();
  const available = useNoiseSuppressionSupport();
  return { enabled, toggle, available, active: enabled && available };
}
