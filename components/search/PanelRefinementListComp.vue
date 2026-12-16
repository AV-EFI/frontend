<template>
    <ais-panel role="region" :aria-labelledby="`facet-title-${props.attributeName}`" :class-names="{
        'ais-Panel': 'collapse collapse-arrow bg-white border-2 border-base-200 dark:border-gray-700 rounded-lg mb-2 max-md:!w-[90vw]',
        'ais-Panel-body': 'collapse-content !pl-0 !pr-0 bg-gray-50 dark:bg-gray-900 dark:text-white text-xs ',
        'ais-Panel-header': 'collapse-title bg-white dark:bg-gray-900 dark:text-white !min-h-5 !mb-0 flex flex-row items-center justify-between gap-2 text-left'
    }"
    >
        <!-- Header -->
        <template #header>
            <div class="flex items-center gap-2">
                <Icon :name="facetIcon" class="icon-inline"
                      aria-hidden="true" />
                <h3 :id="`facet-title-${props.attributeName}`" class="my-auto font-bold">
                    {{ $t(props.headerText as string) }}
                </h3>
                <span v-if="isRefined" class="inline-block size-2.5 shrink-0 rounded-full bg-highlight ring-1 ring-base-content/40"><span class="sr-only">{{ $t('activeFacets') }}</span></span>
            </div>

            <MicroBadgeCategoryComp v-if="props.category" :category="props.category" :dense="true" class="my-auto" />
        </template>

        <!-- Body -->
        <template #default>
            <!-- ===== NUMERIC: slider + inputs ===== -->
            <ais-range-input v-if="isNumeric" :key="`range-${props.attributeName}`" :attribute="props.attributeName">
                <template #default="s">
                    <!-- Slider -->
                    <div class="p-4 m-4">
                        <Slider :model-value="pendingModel(s?.currentRefinement ?? {}, s?.range ?? {})"
                                :min="boundMin(s?.range ?? {})" :max="boundMax(s?.range ?? {})" :step="1" thumb-label
                                class="w-full h-8 slider-primary"
                                :aria-labelledby="`facet-title-${props.attributeName}`"
                                @update:model-value="onSliderChangeLocal($event, s?.range ?? {})" />
                    </div>

                    <!-- Numeric inputs (update local only) -->
                    <div class="flex flex-row justify-around mt-2 p-2 gap-3">
                        <input :id="`${inputId}-min`" type="number" inputmode="numeric"
                               class="input input-bordered input-xs w-24 bg-white dark:bg-gray-900 text-neutral-700 dark:text-neutral-300"
                               :placeholder="String(boundMin(s?.range ?? {}))" :min="boundMin(s?.range ?? {})"
                               :max="boundMax(s?.range ?? {})" :value="(pending?.[0] ?? boundMin(s?.range ?? {}))"
                               :disabled="!(s?.canRefine ?? false)" @change="onMinChangeLocal($event, s?.range ?? {})">
                        <div class="w-1/3 flex flex-col justify-center mb-3.5 max-w-16">
                            <Icon class="mx-auto" name="tabler:arrow-right" />
                        </div>
                        <input :id="`${inputId}-max`" type="number" inputmode="numeric"
                               class="input input-bordered input-xs w-24 bg-white dark:bg-gray-900 text-neutral-700 dark:text-neutral-300"
                               :placeholder="String(boundMax(s?.range ?? {}))" :min="boundMin(s?.range ?? {})"
                               :max="boundMax(s?.range ?? {})" :value="(pending?.[1] ?? boundMax(s?.range ?? {}))"
                               :disabled="!(s?.canRefine ?? false)" @change="onMaxChangeLocal($event, s?.range ?? {})">
                    </div>

                    <!-- Actions -->
                    <div class="text-center flex flex-row mt-4 mx-2 gap-2">
                        <button class="btn btn-block btn-sm w-1/2" :disabled="!(s?.canRefine ?? false)"
                                @click="resetLocal(s?.range ?? {})">
                            {{ $t('reset') }}
                        </button>
                        <button class="btn btn-block btn-sm w-1/2 btn-primary"
                                :disabled="!(s?.canRefine ?? false) || !hasUnsaved(s?.currentRefinement ?? {}, s?.range ?? {})"
                                :aria-disabled="!(s?.canRefine ?? false) || !hasUnsaved(s?.currentRefinement ?? {}, s?.range ?? {})"
                                @click="s?.refine && applyRefinement(s.refine, s?.range ?? {})">
                            {{ $t('apply') }}
                            <span v-if="hasUnsaved(s?.currentRefinement ?? {}, s?.range ?? {})"
                                  class="ml-1 text-md align-top text-warning-500 dark:text-warning-400">•</span>
                        </button>
                    </div>
                </template>
            </ais-range-input>

            <!-- ===== STRING: refinement list ===== -->
            <ais-refinement-list v-else :attribute="props.attributeName" :operator="props.operatorType"
                                 :sort-by="refinementSortBy" :searchable="props.isSearchable" :limit="5" :show-more="true"
                                 :show-more-limit="10" :class-names="{
                                     'ais-RefinementList-labelText': 'text-xs',
                                     'ais-RefinementList-checkbox': 'checkbox !w-4 !h-4 mr-2',
                                     'ais-RefinementList-count': 'badge badge-secondary font-bold text-white text-xs'
                                 }">
                <template #noResults="nr">
                    {{ $t('noResults') }}
                </template>

                <template #showMoreLabel="sm">
                    {{ !(sm?.isShowingMore) ? $t('showMore') : $t('showLess') }}
                </template>

                <template #default="s">
                    <div v-if="props.isSearchable" class="px-2 pt-2">
                        <div class="relative">
                            <Icon
                                name="tabler:search"
                                class="facet-search-icon pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/70"
                                aria-hidden="true"
                            />

                            <input
                                type="search"
                                role="searchbox"
                                class="facet-search-input input input-bordered input-sm w-full bg-white pl-2 pr-3 text-sm text-neutral-700 placeholder:text-zinc-400 focus:border-primary focus:outline-none dark:bg-gray-900 dark:text-neutral-300 dark:placeholder:text-zinc-300/60"
                                :placeholder="$t('search')"
                                :aria-label="$t('searchInFacet', { facetName: $t(props.headerText as string) })"
                                @input="s?.searchForItems?.(($event.target as HTMLInputElement)?.value ?? '')"
                            >
                        </div>
                    </div>

                    <div v-if="!(s?.items?.length)" class="max-w-62.5 mx-auto my-2">
                        <p>{{ $t('noResults') }}</p>
                        <p>{{ $t('tryAdjustingFacets') }}</p>
                    </div>

                    <ul v-if="(s?.items?.length ?? 0) > 0" class="ais-RefinementList py-2 max-md:max-w-75"
                        :aria-label="refinementGroupScreenreaderText()">
                        <li v-for="item in (s?.items ?? [])" :key="item.value" class="ais-RefinementList-item max-w-62.5">
                            <label class="ais-RefinementList-label" :for="refinementItemId(item)">
                                <input
                                    :id="refinementItemId(item)"
                                    class="ais-RefinementList-checkbox checkbox-primary checkbox checkbox-xs"
                                    type="checkbox"
                                    name="checkbox"
                                    :value="item.value"
                                    :checked="item.isRefined ?? 'checked'"
                                    :aria-checked="item.isRefined"
                                    :aria-label="refinementItemScreenreaderText(item)"
                                    @change="handleFacetToggle(s?.refine, item.value)"
                                />
                                <span aria-hidden="true">
                                    {{ $t(item.label.replace('_', ':')) }}
                                </span>
                                <span aria-hidden="true" class="ais-RefinementList-count badge bg-neutral text-xs font-bold text-white">
                                    {{ item.count }}
                                </span>
                            </label>
                        </li>
                    </ul>

                    <button v-if="(s?.items?.length ?? 0) > 0" class="btn btn-sm btn-primary btn-outline btn-block mx-auto"
                            :disabled="!(s?.canToggleShowMore ?? false)" :aria-expanded="(s?.isShowingMore ?? false).toString()"
                            @click="s?.toggleShowMore?.()">
                        {{ !(s?.isShowingMore) ? $t('showMore') : $t('showLess') }}
                    </button>
                </template>
            </ais-refinement-list>
        </template>
    </ais-panel>
</template>

<script lang="ts" setup>
/* eslint-disable @typescript-eslint/no-explicit-any */

import { computed, inject, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Slider from '@vueform/slider';
import { SEARCH_REFINEMENT_COORDINATOR_KEY } from '~/composables/searchRefinementCoordinator';
import { useAppliedFacets } from '~/composables/useAppliedFacets';

// Kept outside the template: an inline array is a new value on every render, which makes
// vue-instantsearch rebuild the widget and send another search request.
const refinementSortBy = ['isRefined', 'count', 'name:asc'];

const props = withDefaults(defineProps<{
    headerText?: string
    attributeName?: string
    operatorType?: string
    isSearchable?: boolean
    translateLabel?: boolean
    category?: string | null
    inputType?: string | null
    fallbackMin?: number
    fallbackMax?: number
}>(), {
    operatorType: 'or',
    isSearchable: true,
    translateLabel: false,
    category: null,
    inputType: null,
    fallbackMin: 0,
    fallbackMax: 300
});

const inputId = `facet-search-${props.attributeName}_${Math.random().toString(36).substring(2, 15)}`;
const { t } = useI18n();

const isDurationName = computed(
    () => props.attributeName === 'item_duration_in_minutes' || props.attributeName === 'duration_in_minutes'
);
const isNumeric = computed(() =>
    props.inputType === 'numeric' ? true : props.inputType === 'string' ? false : isDurationName.value
);

// ----- local pending/applied state (so we only refine on submit) -----
const pending = ref<[number, number] | null>(null);
const lastApplied = ref<[number, number] | null>(null);

const refinementCoordinator = inject(SEARCH_REFINEMENT_COORDINATOR_KEY, null);
const isRefined = useAppliedFacets().isRefined(() => props.attributeName ?? '');

// helpers
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const boundMin = (range: { min?: number }) => (isFiniteNumber(range.min) ? Math.floor(range.min) : props.fallbackMin);
const boundMax = (range: { max?: number }) => (isFiniteNumber(range.max) ? Math.ceil(range.max) : props.fallbackMax);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));
const normalizePair = (lo: number, hi: number, min: number, max: number): [number, number] => {
    const a = clamp(lo, min, max);
    const b = clamp(hi, min, max);
    return a <= b ? [a, b] : [b, a];
};

function appliedFromCR(cr: { min?: number; max?: number }, range: { min?: number; max?: number }): [number, number] {
    const lo = cr?.min ?? boundMin(range);
    const hi = cr?.max ?? boundMax(range);
    return normalizePair(lo, hi, boundMin(range), boundMax(range));
}

function pendingModel(cr: any, range: any): [number, number] {
    const applied = appliedFromCR(cr ?? {}, range ?? {});
    if (!pending.value || !lastApplied.value || pendingChangedExternally(applied)) {
        pending.value = [...applied];
        lastApplied.value = [...applied];
    }
    return pending.value!;
}
function pendingChangedExternally(applied: [number, number]) {
    return !lastApplied.value || lastApplied.value[0] !== applied[0] || lastApplied.value[1] !== applied[1];
}

// UI interactions — update local only
function onSliderChangeLocal(val: [number, number], range: any) {
    const [lo, hi] = normalizePair(val?.[0] ?? 0, val?.[1] ?? 0, boundMin(range ?? {}), boundMax(range ?? {}));
    pending.value = [lo, hi];
}
function onMinChangeLocal(e: Event, range: any) {
    const lo = clamp(Number((e.target as HTMLInputElement).value), boundMin(range ?? {}), boundMax(range ?? {}));
    const hi = pending.value?.[1] ?? boundMax(range ?? {});
    pending.value = normalizePair(lo, hi, boundMin(range ?? {}), boundMax(range ?? {}));
}
function onMaxChangeLocal(e: Event, range: any) {
    const hi = clamp(Number((e.target as HTMLInputElement).value), boundMin(range ?? {}), boundMax(range ?? {}));
    const lo = pending.value?.[0] ?? boundMin(range ?? {});
    pending.value = normalizePair(lo, hi, boundMin(range ?? {}), boundMax(range ?? {}));
}

// buttons
function resetLocal(range: any) {
    pending.value = [boundMin(range ?? {}), boundMax(range ?? {})];
}

function handleFacetToggle(refine: ((value: unknown) => void) | undefined, value: unknown) {
    if (!refine) return;

    if (refinementCoordinator) {
        refinementCoordinator.runRefinementAction('panel-facet-toggle', () => {
            refine(value);
        });
        return;
    }

    refine(value);
}

function applyRefinement(refine: (v: any) => void, range: any) {
    try {
        if (!pending.value) return;
        const [lo, hi] = pending.value;
        if (lo === boundMin(range ?? {}) && hi === boundMax(range ?? {})) {
            if (refinementCoordinator) {
                refinementCoordinator.runRefinementAction('panel-range-apply', () => {
                    refine?.({ min: undefined, max: undefined });
                });
            } else {
                refine?.({ min: undefined, max: undefined });
            }
            lastApplied.value = [lo, hi];
            return;
        }

        if (refinementCoordinator) {
            refinementCoordinator.runRefinementAction('panel-range-apply', () => {
                refine?.({ min: lo, max: hi });
            });
        } else {
            refine?.({ min: lo, max: hi });
        }
        lastApplied.value = [lo, hi];

    }
    catch (error) {
        console.error('Error applying refinement:', error);
    }
}
function hasUnsaved(cr: any, range: any) {
    const applied = appliedFromCR(cr ?? {}, range ?? {});
    const p = pending.value ?? applied;
    return p[0] !== applied[0] || p[1] !== applied[1];
}

// facet icon mapping
import { FACET_ICON_MAP as ICON_MAP } from '@/models/interfaces/manual/IFacetIconMapping';
const facetIcon = computed(() => ICON_MAP[props.attributeName as string] || 'tabler-adjustments-horizontal');

function translatedFacetLabel(raw: string) {
    return t(raw.replace('_', ':'));
}

function refinementItemId(item: { value: string }) {
    return `facet-option-${props.attributeName}-${String(item.value).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function refinementGroupScreenreaderText() {
    return t('showFacetsFor', {
        headerText: t(props.headerText as string),
        category: props.category ? t(props.category as string) : t('category'),
    });
}

function refinementItemScreenreaderText(item: { label: string; count?: number; isRefined?: boolean }) {
    return t('refinementOption', {
        facetName: t(props.headerText as string),
        category: props.category ? t(props.category as string) : t('category'),
        label: translatedFacetLabel(item.label),
        count: String(item.count ?? 0),
        state: item.isRefined ? t('selected') : t('notSelected'),
    });
}
</script>

<style lang="scss">
.slider-primary {
  --slider-connect-bg: var(--primary-50) !important;
  --slider-tooltip-bg: var(--secondary) !important;
  --slider-handle-ring-color: var(--accent) !important;
}
</style>
