import { collectFacetValues, uniqueValues } from '~/utils/facetValues';
import { get } from '~/utils/objectPath';

const MANIFESTATION_FIELDS: Record<string, string> = {
  'has_record.described_by.has_issuer_name': 'has_issuer_name',
  'has_record.is_manifestation_of': 'episode',
  'has_record.has_event.type': 'manifestation_event_type',
  'has_record.has_event.category': 'manifestation_event_type',
};

const ITEM_FIELDS: Record<string, string> = {
  'has_record.has_access_status': 'has_access_status',
  'has_record.has_format.type': 'has_format_type',
  'has_record.has_colour_type': 'has_colour_type',
  'has_record.has_sound_type': 'has_sound_type',
  'has_record.in_language.code': 'in_language_code',
  'has_record.element_type': 'item_element_type',
};

const MAX_SUGGESTIONS = 100;

type ManifestationLike = { items?: unknown[] | null };

/** Where a filter value occurs and which facets it belongs to. */
export type FacetValueInfo = {
  iconKeys: Set<string>;
  manifestation: boolean;
  item: boolean;
};

function fieldValues(source: unknown, fields: Record<string, string>): string[] {
  return uniqueValues(Object.keys(fields).flatMap(path => collectFacetValues(get(source, path))));
}

function itemsOf(manifestation: ManifestationLike): unknown[] {
  return Array.isArray(manifestation?.items) ? manifestation.items : [];
}

/** Walks all records once, so sorting and labelling do not have to search them again. */
export function indexFacetValues(manifestations: ManifestationLike[]): Map<string, FacetValueInfo> {
  const index = new Map<string, FacetValueInfo>();

  const add = (source: unknown, fields: Record<string, string>, level: 'manifestation' | 'item') => {
    for (const [path, iconKey] of Object.entries(fields)) {
      for (const value of uniqueValues(collectFacetValues(get(source, path)))) {
        const info = index.get(value) ?? { iconKeys: new Set<string>(), manifestation: false, item: false };
        info.iconKeys.add(iconKey);
        info[level] = true;
        index.set(value, info);
      }
    }
  };

  for (const manifestation of manifestations) {
    add(manifestation, MANIFESTATION_FIELDS, 'manifestation');
    for (const item of itemsOf(manifestation)) add(item, ITEM_FIELDS, 'item');
  }

  return index;
}

/**
 * Keeps manifestations that match every manifestation-level value and, if item-level values
 * are selected, only their items that match all of them.
 */
export function filterManifestations<T extends ManifestationLike>(
  manifestations: T[],
  selected: string[],
  index: Map<string, FacetValueInfo>,
): T[] {
  if (!selected.length) return manifestations;

  const manifestationQueries = selected.filter(value => index.get(value)?.manifestation);
  const itemQueries = selected.filter(value => index.get(value)?.item && !index.get(value)?.manifestation);
  const matches = (values: string[], queries: string[]) => queries.every(query => values.includes(query));

  return manifestations.flatMap((manifestation): T[] => {
    if (!matches(fieldValues(manifestation, MANIFESTATION_FIELDS), manifestationQueries)) return [];

    const items = itemsOf(manifestation);
    if (!itemQueries.length) return [{ ...manifestation, items }];

    const matching = items.filter(item => matches(fieldValues(item, ITEM_FIELDS), itemQueries));
    return matching.length ? [{ ...manifestation, items: matching }] : [];
  });
}

/** The values offered as filters, limited to keep the list usable. */
export function suggestionValues(manifestations: ManifestationLike[]): string[] {
  const values = new Set<string>();

  for (const manifestation of manifestations) {
    const ofManifestation = uniqueValues([
      ...fieldValues(manifestation, MANIFESTATION_FIELDS),
      ...itemsOf(manifestation).flatMap(item => fieldValues(item, ITEM_FIELDS)),
    ]);
    for (const value of ofManifestation) {
      values.add(value);
      if (values.size >= MAX_SUGGESTIONS) return [...values];
    }
  }

  return [...values];
}
