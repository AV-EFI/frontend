/** Reads a dotted path. Arrays on the way are mapped, flattened and reduced to distinct values. */
export function get(obj: unknown, path: string): unknown {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let current: unknown = obj;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part === undefined) return undefined;

    if (Array.isArray(current)) {
      const values = current.map(item => get(item, parts.slice(i).join('.'))).flat().filter(x => x != null);
      return Array.from(new Set(values));
    }
    current = (current as Record<string, unknown> | null | undefined)?.[part];
    if (current == null) return current;
  }
  return current;
}

/** True when the path leads to a non-empty value. */
export function has(obj: unknown, path: string): boolean {
  const value = get(obj, path);
  return value !== undefined && value !== null && !(Array.isArray(value) && value.length === 0) && value !== '';
}
