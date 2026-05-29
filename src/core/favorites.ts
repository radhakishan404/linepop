const KEY = "linepop_favorite_templates";

export function loadFavoriteTemplateIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteTemplateIds(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 5)));
  } catch {
    /* noop */
  }
}

export function toggleFavorite(id: string, current: string[]): string[] {
  if (current.includes(id)) return current.filter((x) => x !== id);
  const next = [id, ...current.filter((x) => x !== id)];
  return next.slice(0, 5);
}
