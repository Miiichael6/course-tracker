import { loadFullDialogs, saveFullDialogs } from "../utils/preferences";
import { createSwitchStore } from "./createSwitchStore";

/** Review dialogs at full size (on) or medium (off). */
export const useDialogSize = createSwitchStore(loadFullDialogs, saveFullDialogs);
