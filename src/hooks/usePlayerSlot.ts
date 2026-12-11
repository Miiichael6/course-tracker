import { useEffect, useState } from "react";

/** Puts the slot where it belongs inside the player; called again whenever the player's DOM changes. */
export type PlaceSlot = (slot: HTMLElement, stage: HTMLElement) => void;

/**
 * The packaged Video.js skins have no slots for extra controls, so this creates an element that
 * `place` moves into the skin's DOM (internal classes, hence @videojs/react is pinned), for a
 * portal to render into. `place` should be a module-level function: a new one re-creates the slot.
 */
export function usePlayerSlot(stage: HTMLElement | null, className: string, place: PlaceSlot): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!stage) return;
    const holder = document.createElement("span");
    holder.className = className;

    // The controls may render after the player mounts.
    const observer = new MutationObserver(() => place(holder, stage));
    observer.observe(stage, { childList: true, subtree: true });
    place(holder, stage);
    setSlot(holder);

    return () => {
      observer.disconnect();
      holder.remove();
      setSlot(null);
    };
  }, [stage, className, place]);

  return slot;
}
