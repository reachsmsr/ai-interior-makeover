const key = "artisloft-saved-makeovers";
export function savedIds(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)).slice(0, 50) : [];
  } catch { return []; }
}
export function rememberSavedId(id: string) {
  try { localStorage.setItem(key, JSON.stringify([id, ...savedIds().filter(value => value !== id)].slice(0, 50))); }
  catch { /* The share link remains available if local storage is disabled. */ }
}
