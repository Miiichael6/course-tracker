import type { LibraryItem } from "../types";

/**
 * Courses as the grid shows them: favorites first, each group keeping the order it came in
 * (last opened first), or only the favorites when the filter is on.
 */
export function arrangeLibrary(items: LibraryItem[], favoritesOnly: boolean): LibraryItem[] {
  const favorites = items.filter((item) => item.favorite);
  if (favoritesOnly) return favorites;
  return [...favorites, ...items.filter((item) => !item.favorite)];
}

export function countFavorites(items: LibraryItem[]): number {
  return items.filter((item) => item.favorite).length;
}

/** The same list with one course's favorite mark changed, to show it without reloading. */
export function withFavorite(items: LibraryItem[], id: string, favorite: boolean): LibraryItem[] {
  return items.map((item) => (item.id === id ? { ...item, favorite } : item));
}
