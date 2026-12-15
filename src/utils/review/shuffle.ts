export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 0…length-1 mixed, never left in order (that would give the answer away). */
export function shuffledIndexes(length: number): number[] {
  const order = shuffled(Array.from({ length }, (_, index) => index));
  const alreadySorted = order.every((value, index) => value === index);
  return alreadySorted && length > 1 ? [...order.slice(1), order[0]] : order;
}

/** Moves the item at `from` to position `to`, shifting the ones between. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const result = [...items];
  const [moved] = result.splice(from, 1);
  result.splice(to, 0, moved);
  return result;
}
