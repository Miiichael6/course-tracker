import { setGameSoundsEnabled } from "../audio/gameSounds";
import { loadGameSounds } from "../utils/preferences";
import { createSwitchStore } from "./createSwitchStore";

/** Sounds of the minigames on or off. */
export const useGameSounds = createSwitchStore(loadGameSounds, setGameSoundsEnabled);
