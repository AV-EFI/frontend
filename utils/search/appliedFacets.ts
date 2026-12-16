/**
 * Read access to the applied search filters. The URL is their persisted form
 * (`subjects[0]=...`, `numericRefinement[production_in_year][>=]=...`).
 */

export function normalizedValue(value: unknown): string {
  return String(value ?? '').trim();
}

/** Parameters that steer the search but are not list facets. */
function isSearchControlParam(key: string): boolean {
  return (
    key === 'query' ||
    key === 'page' ||
    key === 'numericRefinement' ||
    key.startsWith('numericRefinement[') ||
    key.startsWith('range_')
  );
}

/** Values of one facet, in InstantSearch's indexed format (attr[0]=v) or as repeated keys (attr=v). */
export function readFacetValues(query: Record<string, unknown>, attribute: string): string[] {
  const values = new Set<string>();

  for (let i = 0; `${attribute}[${i}]` in query; i++) {
    const value = normalizedValue(query[`${attribute}[${i}]`]);
    if (value) values.add(value);
  }

  if (!values.size) {
    const raw = query[attribute];
    for (const entry of (Array.isArray(raw) ? raw : raw != null ? [raw] : [])) {
      const value = normalizedValue(entry);
      if (value) values.add(value);
    }
  }

  return [...values];
}

/** All applied list facets with their values. */
export function readRefinementList(query: Record<string, unknown>): Record<string, string[]> {
  const list: Record<string, string[]> = {};

  for (const [key, raw] of Object.entries(query)) {
    if (isSearchControlParam(key)) continue;

    const attribute = key.match(/^(.+)\[\d+\]$/)?.[1] ?? key;
    for (const entry of (Array.isArray(raw) ? raw : [raw])) {
      const value = normalizedValue(entry);
      if (!value) continue;
      const values = (list[attribute] ??= []);
      if (!values.includes(value)) values.push(value);
    }
  }

  return list;
}

/** True when a filter is applied to the facet, including range filters such as the production year. */
export function isFacetRefined(query: Record<string, unknown>, attribute: string): boolean {
  if (!attribute) return false;

  return Object.entries(query).some(([key, value]) => {
    const targetsFacet = key === attribute
      || key.startsWith(`${attribute}[`)
      || key.includes(`[${attribute}]`);
    const hasValue = Array.isArray(value) ? value.length > 0 : value !== null && value !== '';
    return targetsFacet && hasValue;
  });
}
