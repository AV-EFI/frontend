import { computed, ref, type Ref } from 'vue';
import { getFacetIcon } from '~/models/interfaces/manual/IFacetIconMapping';
import { uniqueValues } from '~/utils/facetValues';
import {
  filterManifestations,
  indexFacetValues,
  suggestionValues,
  type FacetValueInfo,
} from '~/utils/manifestationFilter';

/** A filter value with its translated texts and icon. */
export type FilterSuggestion = {
  value: string;
  label: string;
  context: string;
  icon: string;
};

const LABEL_KEY_BY_ICON_KEY: Record<string, string> = { episode: 'Episode/Part' };

/** Filter state for the manifestations and items of one work. */
export function useManifestationFilter<T extends { items?: unknown[] | null }>(manifestations: Ref<T[]>) {
  const { t } = useI18n();
  const searchQuery = ref<string[]>([]);
  const index = computed(() => indexFacetValues(manifestations.value));

  function contextLabel(info: FacetValueInfo | undefined): string {
    if (!info) return '';
    const levels = [
      info.manifestation ? t('manifestationLevel') : '',
      info.item ? t('itemLevel') : '',
    ];
    const facets = [...info.iconKeys].map(key => t(LABEL_KEY_BY_ICON_KEY[key] ?? key));
    return uniqueValues([...levels, ...facets]).join(', ');
  }

  function iconName(info: FacetValueInfo | undefined): string {
    const first = info ? [...info.iconKeys][0] : undefined;
    return first ? getFacetIcon(first, 'tabler-filter') : 'tabler:filter';
  }

  function describe(value: string): FilterSuggestion {
    const info = index.value.get(value);
    return { value, label: t(value), context: contextLabel(info), icon: iconName(info) };
  }

  // Grouped by facet context first, so that keyboard and screen reader users do not meet
  // values of different kinds interleaved; alphabetical within a group.
  const suggestions = computed(() => suggestionValues(manifestations.value)
    .map(describe)
    .sort((a, b) => a.context.localeCompare(b.context, undefined, { sensitivity: 'base' })
      || a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })));

  const selectedSuggestions = computed(() => searchQuery.value.map(describe));
  const filteredManifestations = computed(() =>
    filterManifestations(manifestations.value, searchQuery.value, index.value));

  function removeSuggestion(value: string) {
    searchQuery.value = searchQuery.value.filter(entry => entry !== value);
  }

  function toggleSuggestion(value: string) {
    if (searchQuery.value.includes(value)) removeSuggestion(value);
    else searchQuery.value = [...searchQuery.value, value];
  }

  return {
    suggestions,
    selectedSuggestions,
    filteredManifestations,
    toggleSuggestion,
    removeSuggestion,
  };
}
