import { useState } from "react";
import { playSound } from "../audio/gameSounds";
import { emptyPlacement, placeChip } from "../utils/review/placement";
import { useFlip } from "./useFlip";
import { usePointerDrag } from "./usePointerDrag";

/** Zone id of the bank, where chips go back to. */
export const BANK_ZONE = "bank";

interface Options {
  onePerZone: boolean;
  disabled: boolean;
}

/**
 * Chips that go into zones by dragging them, or by picking one and then its zone. They glide to
 * their place within the element that gets `boardRef`.
 */
export function useChipPlacement(chips: string[], { onePerZone, disabled }: Options) {
  const [placement, setPlacement] = useState(() => emptyPlacement(chips));
  const [selected, setSelected] = useState<string | null>(null);

  const { boardRef, capture } = useFlip<HTMLDivElement>();

  const place = (chip: string, zone: string) => {
    playSound(zone === BANK_ZONE ? "back" : "drop");
    capture();
    setPlacement((current) => placeChip(current, chip, zone === BANK_ZONE ? null : zone, onePerZone));
    setSelected(null);
  };
  const { dragProps, over, dragWidth } = usePointerDrag({
    onDrop: place,
    onRelease: (zone) => {
      capture();
      if (zone === null) playSound("back");
    },
    onGrab: () => playSound("grab"),
    onEnter: () => playSound("pass"),
    disabled,
  });

  const pressZone = (zone: string) => {
    if (selected !== null && !disabled) place(selected, zone);
  };

  /** Picks a chip of the bank; on a placed one, puts the picked chip there or sends it back. */
  const pressChip = (chip: string) => {
    if (disabled) return;
    const zone = placement[chip];
    if (zone === null) {
      playSound(selected === chip ? "deselect" : "select");
      setSelected(selected === chip ? null : chip);
    } else if (selected !== null) place(selected, zone);
    else place(chip, BANK_ZONE);
  };

  return { placement, selected, over, dragWidth, dragProps, boardRef, pressZone, pressChip };
}

export type ChipPlacement = ReturnType<typeof useChipPlacement>;
