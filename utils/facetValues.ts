/** Flattens a field value into filterable strings. Objects contribute their `code` and `type`. */
export function collectFacetValues(value: unknown, target: string[] = []): string[] {
  if (value === null || value === undefined) return target;

  if (Array.isArray(value)) {
    for (const entry of value) collectFacetValues(entry, target);
  } else if (typeof value === 'object') {
    const { code, type } = value as { code?: unknown; type?: unknown };
    if (typeof code === 'string' && code) target.push(code);
    if (typeof type === 'string' && type) target.push(type);
  } else if (String(value) !== '') {
    target.push(String(value));
  }

  return target;
}

/** Trims and removes duplicates regardless of case, keeping the first spelling and order. */
export function uniqueValues(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
    seen.add(trimmed.toLowerCase());
    result.push(trimmed);
  }

  return result;
}
