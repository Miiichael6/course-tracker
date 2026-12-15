/** Where each chip is: the id of its slot or group, or null while it waits in the bank. */
export type Placement = Record<string, string | null>;

export function emptyPlacement(chips: string[]): Placement {
  return Object.fromEntries(chips.map((chip) => [chip, null]));
}

export function chipsIn(placement: Placement, zone: string | null): string[] {
  return Object.keys(placement).filter((chip) => placement[chip] === zone);
}

/**
 * Moves a chip to a zone (null: back to the bank). When zones hold one chip each, the one already
 * there takes the place the new one leaves.
 */
export function placeChip(placement: Placement, chip: string, zone: string | null, onePerZone: boolean): Placement {
  const from = placement[chip];
  if (from === zone) return placement;
  const next = { ...placement, [chip]: zone };
  if (onePerZone && zone !== null) {
    for (const occupant of chipsIn(placement, zone)) next[occupant] = from;
  }
  return next;
}
