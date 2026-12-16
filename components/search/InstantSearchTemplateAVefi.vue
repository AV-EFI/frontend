<template>
    <div>
        <div class="container panel-surface rounded-lg p-2 py-6 lg:px-4">
            <ais-instant-search :search-client="effectiveSearchClient" :index-name="indexName" :show-loading-indicator="true"
                                :routing="extendedRouting" :insights="false" :future="{preserveSharedStateOnUnmount: true }">
                <ais-configure :hits-per-page.camel="20" />
                <SearchStatusBridge @loading="isSearchLoading = $event" />
                <ais-clear-refinements ref="clearRefinementsRef" style="display:none" />
                <GlobalPageTitleComp variant="panel" class="dark:text-white max-w-32 text-left ml-2" tabindex="0">
                    {{ $t('filmresearch') }}
                </GlobalPageTitleComp>
                <div class="divider" />
                <div class="search-panel" role="region" :aria-label="$t('searchpanel')">
                    <ClientOnly>
                        <GlobalFacetDrawer :view-type-checked="viewTypeChecked" :is-search-loading="isSearchLoading" />
                    </ClientOnly>
                    <!-- Center -->
                    <div class="drawer-content w-full flex flex-col items-center justify-center max-md:w-screen" role="region"
                         :aria-label="$t('searchcontent')">
                        <!-- min-h-14 reserves the search field (mt-2 + h-12), which renders only once InstantSearch has its first state.
                             flow-root keeps the field's top margin inside the reserved box instead of moving the box down. -->
                        <div class="search-panel__results w-full p-2"
                             role="region" :aria-label="$t('searchresults')">
                            <div class="searchbox relative flow-root min-h-14" role="search" :aria-label="$t('searchbox')">
                                <ais-search-box>
                                    <template #default="{ currentRefinement, refine, isSearchStalled }">
                                        <div class="flex flex-row mt-2">
                                            <div class="flex flex-row items-center h-12 w-full ">
                                                <SearchQueryAutocomplete ref="queryAutocompleteRef" v-model="localSearchValue" name="search"
                                                                         :placeholder="$t('searchplaceholder')" :clear-title="$t('resetQuery')"
                                                                         :show-info-tooltip="true" :info-tooltip-text="$t('exactSearchTip')" :enforce-list="false"
                                                                         :recent-searches="recentSearchesWithUrl" :autofocus="true" class="flex-1"
                                                                         @submit="handleSearchSubmit($event, refine)" @clear="handleSearchClear(refine)"
                                                                         @recent-search-click="handleRecentSearchClick" @remove-recent="handleRemoveRecentSearch"
                                                                         @clear-history="handleClearAllHistory" />
                                            </div>

                                            <button type="button" class="btn btn-primary lg:btn-lg h-12 rounded-xl rounded-l-none"
                                                    :title="$t('search')" :aria-label="$t('submitSearch')"
                                                    @click="handleSearchSubmit(localSearchValue, refine)">
                                                <Icon class="icon-inline" name="tabler:search" aria-hidden="true" />
                                                <span class="hidden md:inline ml-2">{{ $t('Search') }}</span>
                                            </button>
                                            <!-- Context menu button -->
                                            <div class="relative ml-2" ref="searchMenuRef">
                                                <button type="button" class="btn-icon btn-ghost btn-outline lg:btn-lg"
                                                        @click="toggleSearchMenu" :aria-expanded="searchMenuOpen"
                                                        :aria-label="$t('searchOptions')"
                                                        :title="$t('searchOptions')">
                                                    <Icon name="tabler:dots" />
                                                </button>

                                                <div v-if="searchMenuOpen"
                                                     class="absolute right-0 mt-2 p-2 bg-base-100 border rounded shadow-lg w-56 z-50" @click.stop>
                                                    <ul class="menu menu-compact">
                                                        <li>
                                                            <button @click="shareSearch">
                                                                <Icon name="tabler:share" class="icon-inline" aria-hidden="true" />&nbsp;{{ $t('shareSearch') }}
                                                            </button>
                                                        </li>
                                                        <li>
                                                            <button @click="suggestSearch">
                                                                <Icon name="tabler:message-circle" class="icon-inline" aria-hidden="true" />&nbsp;{{ $t('suggestSearchToAVefi') }}
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </div>

                                            </div>
                                        </div>

                                    </template>
                                </ais-search-box>
                            </div>

                            <div class="mt-2 mb-2 w-full">
                                <button class="btn btn-block btn-lg btn-primary lg:hidden" :title="$t('showFacetItems')"
                                        @click="$toggleFacetDrawerState">
                                    <Icon name="tabler:chevron-right" />&nbsp;{{ $t('showFacetItems') }}
                                </button>
                            </div>
                            <div
                                v-if="searchBackendError"
                                class="alert alert-error mb-3 text-left"
                                role="alert"
                                aria-live="assertive"
                            >
                                <Icon name="tabler:alert-triangle" class="icon-status" aria-hidden="true" />
                                <span>{{ $t('searchBackendError') }}</span>
                            </div>
                            <div class="w-full">
                                <div class="w-full grid grid-cols-1 lg:grid-cols-5 gap-1 flex-col md:flex-row justify-between"
                                     role="region" :aria-label="$t('filteringsection')">
                                    <!-- The minimum heights match the loaded counts (three stacked stats below lg, one row from lg),
                                         so the panels below do not move when the first results arrive. -->
                                    <div
                                        class="panel-surface w-full flex flex-row items-center justify-center col-span-2 rounded-lg p-2 min-h-59 lg:min-h-22.5">
                                        <ais-stats class="flex flex-row items-center w-full">
                                            <template #default="{ nbHits = 0, results }">
                                                <span v-if="isSearchLoading" id="custom-spinner"
                                                      class="loading loading-spinner loading-md text-primary" />
                                                <div v-else class="stats stats-vertical w-full lg:stats-horizontal shadow">
                                                    <div class="stat p-2 px-2">
                                                        <div class="stat-title inline-flex items-center gap-1.5">
                                                            <Icon :name="workLevelIcon" class="icon-inline icon-level" aria-hidden="true" />
                                                            {{ $t('works') }}
                                                        </div>
                                                        <div class="stat-value">{{ getDisplayedWorksCount(results?._rawResults[0], nbHits) }}</div>
                                                    </div>

                                                    <div class="stat p-2 px-2">
                                                        <div class="stat-title inline-flex items-center gap-1.5">
                                                            <Icon :name="manifestationLevelIcon" class="icon-inline icon-level" aria-hidden="true" />
                                                            {{ $t('manifestations') }}
                                                        </div>
                                                        <div class="stat-value">{{ results?._rawResults[0]?.nbManifestations }}</div>
                                                    </div>

                                                    <div class="stat p-2 px-2">
                                                        <div class="stat-title inline-flex items-center gap-1.5">
                                                            <Icon :name="itemLevelIcon" class="icon-inline icon-level" aria-hidden="true" />
                                                            {{ $t('items') }}
                                                        </div>
                                                        <div class="stat-value">{{ results?._rawResults[0]?.nbItems }}</div>
                                                    </div>
                                                </div>
                                            </template>
                                        </ais-stats>
                                    </div>
                                    <div class="panel-surface col-span-full md:col-span-3 rounded-lg" role="region"
                                         :aria-label="$t('activeFacets')">
                                        <div
                                            class="lg:col-span-full p-2 flex flex-col md:flex-row justify-between w-full rounded-t-lg rounded-b-none">
                                            <div class="w-full md:w-1/2 flex flex-row justify-start">
                                                <h2 id="active-facets-heading" class="font-bold text-base-content" tabindex="-1">
                                                    {{ $t('activeFacets') }}
                                                </h2>
                                            </div>
                                            <div class="w-full md:w-1/2 flex flex-row justify-end">
                                                <button
                                                    type="button"
                                                    class="btn-danger-outline btn-sm"
                                                    @click="handleClearAllRefinements"
                                                    :aria-label="$t('clearallfilters')"
                                                >
                                                    <Icon name="tabler:trash" class="icon-inline" aria-hidden="true" /> <span>{{ $t('clearallfilters') }}</span>
                                                </button>
                                            </div>
                                        </div>
                                        <!-- min-h-9 reserves one text line (p-2 + h-5) for the filters, which render with the first results. -->
                                        <div class="w-full rounded-t-none rounded-b-lg p-2 min-h-9" role="group"
                                             aria-labelledby="active-facets-heading">
                                            <ais-current-refinements :class-names="{
                                                'ais-CurrentRefinements-list': 'flex flex-row flex-wrap gap-2',
                                                'ais-CurrentRefinements-item': 'filter-chip w-full p-1 md:w-auto md:max-w-xs',
                                                'ais-CurrentRefinements-delete': 'link link-hover text-error',
                                                'ais-ClearRefinements-button': 'btn-danger',
                                            }">
                                                <template v-slot="{ items }">
                                                    <div v-if="items.length === 0 && !hasProductionYearRefinement" class="text-base-content/70 text-sm">
                                                        {{ $t('nofacetsselected') }}
                                                    </div>
                                                </template>
                                                <template #item="{ item, refine, createURL }">
                                                    <div class="flex flex-col gap-1">
                                                        <span class="text-left w-full">
                                                            <strong class="font-bold text-sm">
                                                                {{ $t(item.label.split(".").at(-1)) }}:
                                                            </strong>
                                                        </span>
                                                        <ul class="list-none p-0 m-0" role="list">
                                                            <li v-for="refinement in item.refinements"
                                                                :key="[refinement.attribute, refinement.type, refinement.value, refinement.operator].join(':')"
                                                                class="flex items-center" role="listitem">
                                                                <a :href="createURL(refinement)"
                                                                   class="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 accent"
                                                                   :aria-label="`${$t('remove')} ${$t(item.label.split('.').at(-1))} ${$t(refinement.label)}`"
                                                                   @click.prevent="handleCurrentRefinementRemove(refine, refinement)">
                                                                    {{ $t(refinement.label) }}
                                                                    <Icon class="icon-inline my-auto" name="tabler:trash" aria-hidden="true" />
                                                                </a>
                                                            </li>
                                                        </ul>
                                                    </div>
                                                </template>
                                                <template #noRefinement>
                                                    <div class="text-gray-500 dark:text-gray-400 text-sm italic p-2">
                                                        {{ $t('nofacetsselected') }}
                                                    </div>
                                                </template>
                                            </ais-current-refinements>
                                            <!-- Custom chip for production year slider -->
                                            <div v-if="hasProductionYearRefinement && productionYearLabel" class="flex flex-row flex-wrap gap-2 mt-2">
                                                <div class="filter-chip flex flex-col items-start p-1 md:w-auto md:max-w-xs">
                                                    <strong class="font-bold text-sm mb-2 mr-2">
                                                        {{ $t('productionyear') }}:
                                                    </strong>
                                                    <button type="button" class="flex flex-row items-start cursor-pointer text-left"
                                                            :aria-label="`${$t('remove')} ${$t('productionyear')} ${productionYearLabel}`"
                                                            @click="clearProductionYearRefinement">
                                                        <span class="text-sm">{{ productionYearLabel }}</span>
                                                        <div class="ml-2 my-auto">
                                                            <Icon class="icon-inline my-auto" name="tabler:trash" aria-hidden="true" />
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div
                                        class="panel-surface form-control w-full col-span-2 flex flex-col justify-end rounded-lg p-2 my-auto gap-y-1 h-full">
                                        <label class="label cursor-pointer text-sm flex justify-between items-center gap-2"
                                               :aria-label="$t('toggleViewType')">
                                            <Icon name="tabler:info-circle" class="icon-inline text-base-content/70"
                                                  :title="$t('viewTypeCheckedWarning')" />
                                            <span class="label-text text-base-content flex-1 text-left">
                                                {{ $t('viewType') }}
                                            </span>
                                            <select v-model="viewTypeChecked" class="select select-primary select-sm w-auto my-auto"
                                                    :aria-label="$t('viewType')">
                                                <option value="accordion">{{ $t('accordionView') }}</option>
                                                <option value="flat">{{ $t('flatView') }}</option>
                                                <option value="table">{{ $t('tableView') }}</option>
                                                <option v-if="isNonProduction" value="compact">{{ $t('compactView') }}</option>
                                            </select>
                                        </label>
                                        <label v-if="viewTypeChecked === 'accordion'"
                                               class="label cursor-pointer text-sm flex justify-between items-center gap-2 my-auto"
                                               :aria-label="$t('toggleExpandAllHandles')">
                                            <Icon v-if="!expandAllHandlesChecked" class="icon-inline"
                                                  name="tabler:layout-navbar-expand" />
                                            <Icon v-else class="icon-inline" name="tabler:layout-navbar-collapse" />
                                            <span v-if="!expandAllHandlesChecked"
                                                  class="label-text text-base-content flex-1 text-left">
                                                {{ $t('expandAll') }}
                                            </span>
                                            <span v-else class="label-text text-base-content flex-1 text-left">
                                                {{ $t('collapseAll') }}
                                            </span>

                                            <input v-model="expandAllHandlesChecked" type="checkbox" class="toggle toggle-primary shrink-0"
                                                   :aria-label="expandAllHandlesChecked ? $t('collapseAll') : $t('expandAll')">
                                        </label>
                                    </div>

                                    <!-- min-h-9 reserves the page buttons, which render with the first results. -->
                                    <LazyDetailPaginationComp
                                        class="col-span-full md:col-span-3 rounded-lg min-h-9"
                                        :is-search-loading="isSearchLoading"
                                    />
                                </div>
                                <div class="flex w-full flex-col">
                                    <div class="divider divider-base-300 w-full">
                                        <span class="text-xs" v-if="searchQuery">
                                            {{ $t('searchResultsFor', { query: searchQuery }) }}
                                        </span>
                                    </div>
                                </div>
                                <div class="overflow-x-auto w-full" style="overflow-y:hidden;">
                                    <ais-hits class="">
                                        <template #default="{ items }">
                                            <SearchNoResultsComp v-if="items.length === 0" class="text-center text-gray-500 py-6" />
                                            <SearchHitsComp v-else :items="items" :view-type-checked="viewTypeChecked"
                                                            :production-details-checked="productionDetailsChecked" :expanded-handles="expandedHandles"
                                                            :expand-all-handles-checked="expandAllHandlesChecked" :is-search-loading="isSearchLoading"
                                                            :current-refinements="currentRefinements" />
                                        </template>
                                    </ais-hits>
                                </div>
                                <LazyDetailPaginationComp :is-search-loading="isSearchLoading" />
                            </div>
                        </div>
                    </div>
                </div>
            </ais-instant-search>
        </div>
    </div>
</template>

<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { SEARCH_REFINEMENT_COORDINATOR_KEY, type SearchRefinementAction } from '~/composables/searchRefinementCoordinator';
import { useMatomoTracking } from '~/composables/useMatomoTracking';
import { getDisplayedWorksCount } from '~/utils/searchResultCounts';
import { getFacetIcon } from '~/models/interfaces/manual/IFacetIconMapping';
import { useRouter, useRoute } from 'vue-router';
const router = useRouter();
const route = useRoute();

const workLevelIcon = getFacetIcon('work');
const manifestationLevelIcon = getFacetIcon('manifestation');
const itemLevelIcon = getFacetIcon('item');

const {
    trackSearchSubmitted,
    trackFacetUsed,
    trackEvent,
    trackResultViewChanged,
} = useMatomoTracking();

const preservedSliderParams = ref<Record<string, string | string[]>>({});


function getProductionYearRefinement() {
    const q = route.query;
    const first = (value: unknown) => Array.isArray(value) ? value[0] : value;

    return {
        from: first(q['numericRefinement[production_in_year][>=]']
            ?? q['[numericRefinement][production_in_year][>=]']
            ?? (q.numericRefinement as any)?.production_in_year?.['>=']),
        to: first(q['numericRefinement[production_in_year][<=]']
            ?? q['[numericRefinement][production_in_year][<=]']
            ?? (q.numericRefinement as any)?.production_in_year?.['<=']),
    };
}

const hasProductionYearRefinement = computed(() => {
    if (forceHideProductionYearChip.value) return false;

    const { from, to } = getProductionYearRefinement();
    return from !== undefined || to !== undefined;
});

const productionYearLabel = computed(() => {
    if (forceHideProductionYearChip.value) return '';

    const { from, to } = getProductionYearRefinement();
    if (from && to) {
        return `${from} – ${to}`;
    } else if (from) {
        return `≥ ${from}`;
    } else if (to) {
        return `≤ ${to}`;
    }
    return '';
});

const isClearingAllRefinements = ref(false);
const clearRefinementsRef = ref<any>(null);

function notifyRefinementAction(action: SearchRefinementAction) {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('avefi:search-refinement-action', {
            detail: {
                action,
                timestamp: Date.now(),
            },
        }));
    }
}

function runRefinementAction(action: SearchRefinementAction, operation: () => void) {
    operation();
    notifyRefinementAction(action);
}

provide(SEARCH_REFINEMENT_COORDINATOR_KEY, {
    runRefinementAction,
    notifyRefinementAction,
});

function handleCurrentRefinementRemove(refine: (refinement: unknown) => void, refinement: unknown) {
    runRefinementAction('current-refinement-remove', () => {
        refine(refinement);
    });
}

async function clearProductionYearRefinement() {
    forceHideProductionYearChip.value = true;

    const updatedQuery: Record<string, any> = { ...route.query };

    delete updatedQuery['numericRefinement[production_in_year][>=]'];
    delete updatedQuery['numericRefinement[production_in_year][<=]'];
    delete updatedQuery['numericRefinement[prodYearsOnly][=]'];
    delete updatedQuery['range_production_in_year'];

    const nextPreserved = { ...preservedSliderParams.value };
    delete nextPreserved['numericRefinement[production_in_year][>=]'];
    delete nextPreserved['numericRefinement[production_in_year][<=]'];
    delete nextPreserved['numericRefinement[prodYearsOnly][=]'];
    preservedSliderParams.value = nextPreserved;

    trackEvent('Facet', 'Production Year Cleared');

    await router.replace({
        path: route.path,
        query: updatedQuery,
    });

    await nextTick();

    if (process.client) {
        window.dispatchEvent(new CustomEvent('avefi:clear-production-year'));
    }

    notifyRefinementAction('clear-production-year');
}

async function handleClearAllRefinements() {
    isClearingAllRefinements.value = true;

    try {
        trackEvent('Facets', 'Clear All Clicked');

        if (hasProductionYearRefinement.value) {
            await clearProductionYearRefinement();
        }

        await nextTick();

        const nextQuery: Record<string, string | string[]> = {};
        const currentQuery = route.query?.query;
        if (Array.isArray(currentQuery)) {
            const queryValues = currentQuery.filter((value): value is string => typeof value === 'string');
            if (queryValues.length) {
                nextQuery.query = queryValues;
            }
        } else if (typeof currentQuery === 'string') {
            nextQuery.query = currentQuery;
        }

        await router.replace({
            path: route.path,
            query: nextQuery,
        });

        const clearBtn = clearRefinementsRef.value?.$el?.querySelector('button');
        if (clearBtn instanceof HTMLElement) {
            clearBtn.click();
        }

        await nextTick();
        notifyRefinementAction('clear-all-refinements');
    } finally {
        isClearingAllRefinements.value = false;
    }
}

import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount, provide } from 'vue';
import { useAppliedFacets } from '~/composables/useAppliedFacets';
import { createSearchRequestClient, type FacetSuggestionResponse } from '~/utils/search/searchRequestClient';
import { createSearchStateMapping } from '~/utils/search/searchStateMapping';
import { history as defaultRouter } from 'instantsearch.js/es/lib/routers';
import type { UiState } from 'instantsearch.js/es/types/ui-state';
import { patchUserPreferences, readUserPreferences } from '~/utils/userPreferences';
import type { SearchResultViewType } from '~/utils/userPreferences';

type SuggestionFetch = <T>(request: string, options?: Record<string, unknown>) => Promise<T>;
const globalFetch = (globalThis as typeof globalThis & { $fetch?: SuggestionFetch }).$fetch;
const nuxtApp = typeof useNuxtApp === 'function' ? useNuxtApp() : {};
const { $toggleFacetDrawerState, $toast }: any = nuxtApp;
const nuxtFetch = ((nuxtApp as { $fetch?: SuggestionFetch }).$fetch ?? globalFetch) as SuggestionFetch;

const props = defineProps({
    searchClient: {
        type: Object,
        required: true,
    },
    indexName: {
        type: String,
        required: true,
        default: useRuntimeConfig().public.ELASTIC_INDEX,
    },
});

// toggle top right
const viewTypeChecked = ref<SearchResultViewType>('accordion');
const isNonProduction = computed(() => process.env.NODE_ENV !== 'production');

const isRestoringViewType = ref(true);

onMounted(async () => {
    if (typeof window !== 'undefined') {
        const stored = readUserPreferences().search.resultViewType;
        if (stored !== 'compact' || isNonProduction.value) {
            viewTypeChecked.value = stored;
        }
    }

    await nextTick();
    isRestoringViewType.value = false;
});

watch(viewTypeChecked, (newValue) => {
    patchUserPreferences({ search: { resultViewType: newValue } });

    if (isRestoringViewType.value) return;

    trackResultViewChanged(newValue);
});

const forceHideProductionYearChip = ref(false);

const expandAllHandlesChecked = ref(false);

const productionDetailsChecked = ref(true);

const expandedHandles = ref<Set<string>>(new Set());

const searchQuery = ref('');
const localSearchValue = ref('');

// Search history
const { addToSearchHistory, getSearchHistory, removeFromHistory, clearSearchHistory } = useSearchHistory();
const queryAutocompleteRef = ref<{ focusInput?: () => void } | null>(null);

// Get full history items with URLs
const recentSearchesWithUrl = computed(() => {
    const history = getSearchHistory();
    return history;
});

function queryObjectFromUrlSearch(): Record<string, unknown> {
    if (typeof window === 'undefined') return {};

    const query: Record<string, unknown> = {};
    const params = new URLSearchParams(window.location.search);

    params.forEach((value, key) => {
        const current = query[key];
        if (Array.isArray(current)) {
            current.push(value);
        } else if (current !== undefined) {
            query[key] = [current, value];
        } else {
            query[key] = value;
        }
    });

    return query;
}

function queryTextFromRouteQuery(query: Record<string, unknown>): string {
    const rawQuery = Array.isArray(query.query) ? query.query[0] : query.query;
    return rawQuery === undefined || rawQuery === null ? '' : String(rawQuery);
}

function syncSearchValueFromRouteQuery(query: Record<string, unknown>) {
    applySearchQueryValue(queryTextFromRouteQuery(query));
}

const applySearchQueryValue = (value: unknown) => {
    const normalized = value === undefined || value === null ? '' : String(value);
    localSearchValue.value = normalized;
    searchQuery.value = normalized;
};

function syncSearchFromUrlState() {
    syncSearchValueFromRouteQuery(queryObjectFromUrlSearch());
}

const handlePopState = () => {
    syncSearchFromUrlState();
};

const handleSearchQuerySync = (event: Event) => {
    const query = (event as CustomEvent<{ query?: unknown }>).detail?.query;
    applySearchQueryValue(query);
};

const updateFromStorage = () => {
    syncSearchFromUrlState();
};

onMounted(() => {
    syncSearchFromUrlState();
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('avefi:search-query-sync', handleSearchQuerySync);
    window.addEventListener('storage', updateFromStorage);

    nextTick(() => {
        setTimeout(() => {
            queryAutocompleteRef.value?.focusInput?.();
        }, 80);
    });
});

onBeforeUnmount(() => {
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('avefi:search-query-sync', handleSearchQuerySync);
    window.removeEventListener('storage', updateFromStorage);
});

// URL updates are now handled by InstantSearch router
// No need for manual window.history manipulation

// Search handlers
const handleSearchSubmit = (value: string, refine: (value: string) => void) => {
    const trimmed = value?.trim() || '';

    if (trimmed !== '') {
        const searchUrl = `?query=${encodeURIComponent(trimmed)}`;
        addToSearchHistory(trimmed, searchUrl);

        trackSearchSubmitted('main_search');
        trackEvent('Search', 'Query Length', String(trimmed.length));
    }

    refine(value);
    searchQuery.value = value;
};

const handleSearchClear = (refine: (value: string) => void) => {
    refine('');
    searchQuery.value = '';
    localSearchValue.value = '';

    trackEvent('Search', 'Cleared');
};

const handleRecentSearchClick = (item: any) => {
    trackEvent('Search History', 'Recent Search Clicked');

    if (item.url && item.url.trim()) {
        window.location.href = `/search/${item.url}`;
    } else if (item.query) {
        window.location.href = `/search/?query=${encodeURIComponent(item.query)}`;
    } else {
        console.error('No query or url found in item:', item);
    }
};

const handleRemoveRecentSearch = (query: string) => {
    removeFromHistory(query);
};

const handleClearAllHistory = () => {
    clearSearchHistory();
};

// Context menu + contact form state
const searchMenuOpen = ref(false);
const searchMenuRef = ref<HTMLElement | null>(null);
const toggleSearchMenu = (e?: Event) => {
    if (e) e.stopPropagation();
    searchMenuOpen.value = !searchMenuOpen.value;
};

function shareSearch() {
    searchMenuOpen.value = false;
    const q = searchQuery.value || localSearchValue.value || '';
    const url = typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${window.location.search}`
        : '';

    trackEvent('Search', 'Share Clicked');

    if (typeof navigator !== 'undefined' && (navigator as any).share) {
        try {
            (navigator as any).share({
                title: q || document.title,
                text: q ? `Search: ${q}` : document.title,
                url
            });

            trackEvent('Search', 'Shared Native');
            return;
        } catch (err) {
            console.warn('Web Share failed:', err);
            trackEvent('Search', 'Share Failed');
        }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            $toast?.success?.($t('linkCopied') as string || 'Link copied to clipboard');
            trackEvent('Search', 'Share Link Copied');
        }).catch(() => {
            window.prompt($t('copyLinkPrompt') as string || 'Copy this link', url);
            trackEvent('Search', 'Share Prompt Fallback');
        });
    } else {
        try {
            window.prompt($t('copyLinkPrompt') as string || 'Copy this link', url);
            trackEvent('Search', 'Share Prompt Fallback');
        } catch (e) {
            console.warn('Unable to copy link', e);
        }
    }
}

function syncPreservedSliderParamsFromRoute() {
    const next: Record<string, string | string[]> = {};

    const sliderKeys = [
        'numericRefinement[production_in_year][>=]',
        'numericRefinement[production_in_year][<=]',
        'numericRefinement[prodYearsOnly][=]',
    ];

    for (const key of sliderKeys) {
        const value = route.query[key];

        if (Array.isArray(value)) {
            const values = value.filter((entry): entry is string => typeof entry === 'string');
            if (values.length) {
                next[key] = values;
            }
        } else if (typeof value === 'string') {
            next[key] = value;
        }
    }

    preservedSliderParams.value = next;
}

function suggestSearch() {
    searchMenuOpen.value = false;

    const q = searchQuery.value || localSearchValue.value || '';
    const url = typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${window.location.search}`
        : '';

    const initialMessage = $t('share.suggestTemplate', { query: q, url }) as string;

    window.dispatchEvent(
        new CustomEvent('open-contact-drawer', {
            detail: { initialMessage }
        })
    );

    trackEvent('Search', 'Suggest Search Opened');
}


// Close menus on outside click
const onDocClickForMenu = (ev: MouseEvent) => {
    if (!searchMenuRef.value) return;
    if (!searchMenuRef.value.contains(ev.target as Node)) {
        searchMenuOpen.value = false;
    }
};

onMounted(() => document.addEventListener('click', onDocClickForMenu));
onBeforeUnmount(() => document.removeEventListener('click', onDocClickForMenu));

const { appliedFacets } = useAppliedFacets();
const currentRefinements = computed(() =>
    Object.entries(appliedFacets.value).map(([label, values]) => ({ label, values })));

watch(
    () => route.query,
    (query) => {
        const hasProdYearInRoute =
            query['numericRefinement[production_in_year][>=]'] !== undefined ||
            query['numericRefinement[production_in_year][<=]'] !== undefined ||
            query['numericRefinement[prodYearsOnly][=]'] !== undefined ||
            query['range_production_in_year'] !== undefined;

        if (!hasProdYearInRoute) {
            forceHideProductionYearChip.value = false;
        }
    },
    { deep: true, immediate: true }
);

const searchBackendError = ref(false);
const isSearchLoading = ref(false);

function emitSearchUpdated(ok: boolean, requestCount: number) {
    if (!process.client) return;

    window.dispatchEvent(new CustomEvent('avefi:search-updated', {
        detail: {
            ok,
            requestCount,
            timestamp: Date.now(),
        },
    }));
}

const effectiveSearchClient = createSearchRequestClient(props.searchClient, {
    fetchFacetSuggestions: body => nuxtFetch<FacetSuggestionResponse>('/api/elastic/suggestions', { method: 'POST', body }),
    onBackendError: (failed) => { searchBackendError.value = failed; },
    onSearchUpdated: emitSearchUpdated,
});

const routerInstance = process.client
    ? defaultRouter({
        cleanUrlOnDispose: false,

        // Central sync point: defaultRouter's own pushState bypasses Vue Router and leaves
        // route.query stale. push() runs exactly when InstantSearch writes the URL (facet click,
        // clear all, pagination, …), so Vue Router follows without per-callsite workarounds.
        push(url) {
            window.history.pushState(null, '', url);
            router.replace(url).catch(() => { /* ignore same-location errors */ });
        },

        createURL({ qsModule, location, routeState }) {
            const mergedRouteState = {
                ...routeState,
                ...preservedSliderParams.value,
            };

            const queryString = qsModule.stringify(mergedRouteState, {
                addQueryPrefix: true,
                arrayFormat: 'indices',
                encode: true,
            });

            return `${location.pathname}${queryString}${location.hash}`;
        },
        parseURL({ qsModule, location }) {
            // qsModule.parse() returns querystring's generic ParsedQs shape; the URL's
            // query params are only ever produced by our own createURL() above (via
            // qsModule.stringify(routeState)), so this is safe to treat as UiState.
            return qsModule.parse(location.search.slice(1)) as unknown as UiState;
        },
    })
    : null;


const stateMapping = createSearchStateMapping(props.indexName);

watch(
    () => route.query,
    (newQuery, oldQuery) => {
        syncPreservedSliderParamsFromRoute();
        syncSearchValueFromRouteQuery(newQuery as Record<string, unknown>);

        if (isClearingAllRefinements.value) return;
        if (!oldQuery) return;

        const changedKeys = new Set([
            ...Object.keys(newQuery || {}),
            ...Object.keys(oldQuery || {})
        ]);

        for (const key of changedKeys) {
            const newVal = (newQuery as any)?.[key];
            const oldVal = (oldQuery as any)?.[key];

            if (JSON.stringify(newVal) !== JSON.stringify(oldVal)) {
                if (
                    key !== 'query' &&
                    key !== 'page' &&
                    key !== 'numericRefinement' &&
                    (!key.startsWith('range_') || key === 'range_production_in_year')
                ) {
                    trackFacetUsed(key);
                }
            }
        }
    },
    { deep: true, immediate: true }
);

onMounted(() => {
    syncPreservedSliderParamsFromRoute();
});

// Only use routing on client-side
const extendedRouting = process.client ? {
    router: routerInstance,
    stateMapping: stateMapping,
} : undefined;


</script>
<style scoped lang="scss">
.stat-value {
  text-align: right;
  font-size: 1.5rem;
  font-weight: 700;
}

input[type="search"]::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
  display: none;
}
</style>
