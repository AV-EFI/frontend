import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { useRoute } from 'vue-router';
import { isFacetRefined, readRefinementList } from '~/utils/search/appliedFacets';

/**
 * The applied search filters of the current route. ais-panel's `hasRefinements` only says
 * that a facet offers values, so it cannot mark active facets.
 */
export function useAppliedFacets() {
  const route = useRoute();

  const appliedFacets = computed(() => readRefinementList(route.query));

  function isRefined(attribute: MaybeRefOrGetter<string>) {
    return computed(() => isFacetRefined(route.query, toValue(attribute)));
  }

  return { appliedFacets, isRefined };
}
