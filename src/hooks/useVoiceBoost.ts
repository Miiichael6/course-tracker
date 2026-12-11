import { loadVoiceBoost, saveVoiceBoost } from "../utils/preferences";
import { createSwitchStore } from "./createSwitchStore";

/** "Voz clara" on or off. */
export const useVoiceBoost = createSwitchStore(loadVoiceBoost, saveVoiceBoost);
