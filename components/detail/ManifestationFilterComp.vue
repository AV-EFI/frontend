<template>
    <div>
        <div class="mt-4 flex flex-col gap-3">
            <div class="form-control flex flex-col items-start min-w-0 md:w-80">
                <span class="label w-full pb-1">
                    <span class="label-text text-xs">{{ $t('viewType') }}</span>
                </span>
                <div class="join w-full md:w-auto">
                    <button
                        type="button"
                        class="btn btn-sm join-item flex-1 md:flex-none md:min-w-32"
                        :class="filterDropdownViewMode === 'list' ? 'btn-primary' : 'btn-outline'"
                        :aria-pressed="filterDropdownViewMode === 'list' ? 'true' : 'false'"
                        @click="setFilterDropdownViewMode('list')"
                    >
                        {{ $t('filterViewList') }}
                    </button>
                    <button
                        type="button"
                        class="btn btn-sm join-item flex-1 md:flex-none md:min-w-32"
                        :class="filterDropdownViewMode === 'badges' ? 'btn-primary' : 'btn-outline'"
                        :aria-pressed="filterDropdownViewMode === 'badges' ? 'true' : 'false'"
                        @click="setFilterDropdownViewMode('badges')"
                    >
                        {{ $t('filterViewBadges') }}
                    </button>
                </div>
            </div>

            <div
                class="form-control flex flex-col items-start min-w-0"
                :class="filterDropdownViewMode === 'list' ? 'md:w-96' : 'w-full'"
            >
                <span class="label w-full pb-1">
                    <span class="label-text text-xs">{{ $t('filterItemsAndManifestations') }}</span>
                </span>
                <p id="manifestation-filter-help" class="sr-only">
                    {{ $t('filterItemsAndManifestationsHelp') }}
                </p>

                <!-- Dropdown mode -->
                <div v-if="filterDropdownViewMode === 'list'" class="relative w-full min-w-0" ref="filterDropdownRef">
                    <button
                        ref="filterDropdownButtonRef"
                        type="button"
                        class="btn btn-outline w-full justify-between"
                        :aria-label="$t('filterItemsAndManifestations')"
                        :aria-expanded="filterDropdownOpen ? 'true' : 'false'"
                        aria-controls="manifestation-filter-options"
                        aria-describedby="manifestation-filter-help"
                        @click="toggleFilterDropdown"
                        @keydown.down.prevent="openFilterDropdownAndFocus(0)"
                        @keydown.up.prevent="openFilterDropdownAndFocus(-1)"
                        @keydown.escape.stop="closeFilterDropdown(false)"
                    >
                        <span class="truncate">
                            {{
                                selected.length > 0
                                    ? `${$t('filterItemsAndManifestations')} (${selected.length})`
                                    : $t('filterItemsAndManifestations')
                            }}
                        </span>
                        <Icon
                            :name="filterDropdownOpen ? 'tabler:chevron-up' : 'tabler:chevron-down'"
                            aria-hidden="true"
                        />
                    </button>

                    <div
                        v-if="filterDropdownOpen"
                        id="manifestation-filter-options"
                        class="absolute z-30 mt-1 w-full rounded-md border border-base-300 bg-base-100 shadow-lg"
                        @keydown="onFilterDropdownKeydown"
                    >
                        <fieldset class="max-h-72 flex flex-col overflow-auto p-2">
                            <legend class="sr-only">{{ $t('filterItemsAndManifestations') }}</legend>
                            <label
                                v-for="(suggestion, suggestionIndex) in suggestions"
                                :key="suggestion.value"
                                class="label cursor-pointer justify-start gap-3 py-2"
                                :title="filterLabel(suggestion)"
                            >
                                <input
                                    :ref="(el) => setFilterOptionRef(el, suggestionIndex)"
                                    type="checkbox"
                                    class="checkbox checkbox-sm"
                                    :checked="isSelected(suggestion.value)"
                                    :aria-label="`${$t('filter')}: ${filterLabel(suggestion)}`"
                                    @change="emit('toggle', suggestion.value)"
                                />
                                <Icon :name="suggestion.icon" class="icon-inline text-primary" aria-hidden="true" />
                                <span class="label-text min-w-0">
                                    <span class="block truncate">
                                        {{ suggestion.label }}
                                    </span>
                                    <span class="block text-xs font-normal text-base-content/60">
                                        {{ suggestion.context }}
                                    </span>
                                </span>
                            </label>
                        </fieldset>
                    </div>
                </div>

                <!-- Badge mode (standalone, not inside dropdown) -->
                <div v-else class="rounded-md border border-base-300 bg-base-100 p-1.5 relative w-full min-w-0">
                    <div
                        ref="badgeScrollerEl"
                        class="overflow-x-auto overflow-y-hidden py-2"
                        :class="{ 'pr-14': badgesCanScrollMore }"
                        @scroll.passive="updateBadgesScrollState"
                    >
                        <div ref="badgeScrollerContentEl" class="flex flex-nowrap items-center gap-1 min-w-max">
                            <button
                                v-for="suggestion in suggestions"
                                :key="suggestion.value"
                                type="button"
                                class="badge badge-outline h-7 min-h-0 gap-1 px-1.5 text-xs cursor-pointer shrink-0"
                                :class="isSelected(suggestion.value) ? 'badge-primary' : ''"
                                :aria-pressed="isSelected(suggestion.value) ? 'true' : 'false'"
                                :title="suggestion.label"
                                @click="emit('toggle', suggestion.value)"
                            >
                                <Icon :name="suggestion.icon" class="w-3 h-3" aria-hidden="true" />
                                <span class="truncate max-w-32 leading-tight">
                                    {{ suggestion.label }}
                                </span>
                            </button>
                        </div>
                    </div>
                    <template v-if="badgesCanScrollMore">
                        <div class="pointer-events-none absolute inset-y-0 right-0 w-14 bg-linear-to-l from-base-100 to-transparent"></div>
                        <button
                            type="button"
                            class="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm px-1 text-[10px] uppercase tracking-wide text-base-content/60 hover:text-base-content focus-visible:outline-2 focus-visible:outline-primary"
                            @click="scrollBadgesForward"
                        >
                            {{ $t('filterScrollForMore') }}
                        </button>
                    </template>
                </div>
            </div>
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div v-if="selected.length > 0" class="flex flex-wrap gap-1" :aria-label="$t('selectedFilters')">
                <span v-for="entry in selected" :key="entry.value" class="badge badge-outline gap-1">
                    <Icon :name="entry.icon" class="w-3.5 h-3.5" aria-hidden="true" />
                    {{ entry.label }}
                    <button
                        type="button"
                        class="btn btn-ghost btn-xs px-1 min-h-0 h-auto"
                        :aria-label="`${$t('remove')}: ${entry.label}`"
                        @click="emit('remove', entry.value)"
                    >
                        &times;
                    </button>
                </span>
            </div>
            <p class="ml-auto text-sm text-base-content/70" role="status">
                {{ resultCount }} {{ $t('results') }}
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import type { FilterSuggestion } from '~/composables/useManifestationFilter';
import { patchUserPreferences, readUserPreferences } from '~/utils/userPreferences';

const props = defineProps<{
    suggestions: FilterSuggestion[];
    selected: FilterSuggestion[];
    resultCount: number;
}>();
const emit = defineEmits<{ toggle: [value: string]; remove: [value: string] }>();

const filterDropdownOpen = ref(false);
const filterDropdownRef = ref<HTMLElement | null>(null);
const filterDropdownButtonRef = ref<HTMLButtonElement | null>(null);
const filterOptionRefs = ref<HTMLInputElement[]>([]);
const filterDropdownViewMode = ref<'list' | 'badges'>('list');
const badgeScrollerEl = ref<HTMLElement | null>(null);
const badgeScrollerContentEl = ref<HTMLElement | null>(null);
const badgesCanScrollMore = ref(false);

const isSelected = (value: string) => props.selected.some(entry => entry.value === value);
const filterLabel = (entry: FilterSuggestion) => entry.context ? `${entry.context}: ${entry.label}` : entry.label;

function setFilterDropdownViewMode(mode: 'list' | 'badges') {
    filterDropdownViewMode.value = mode;
    if (mode === 'badges') {
        closeFilterDropdown(false);
    }

    patchUserPreferences({ workDetail: { filterDropdownViewMode: mode } });
}

function setFilterOptionRef(el: unknown, index: number) {
    if (el instanceof HTMLInputElement) {
        filterOptionRefs.value[index] = el;
    }
}

function toggleFilterDropdown() {
    filterDropdownOpen.value = !filterDropdownOpen.value;
}

function closeFilterDropdown(returnFocus = true) {
    filterDropdownOpen.value = false;
    filterOptionRefs.value = [];

    if (returnFocus) {
        nextTick(() => filterDropdownButtonRef.value?.focus());
    }
}

async function openFilterDropdownAndFocus(index = 0) {
    filterDropdownOpen.value = true;
    await nextTick();

    const options = filterOptionRefs.value.filter(Boolean);
    if (!options.length) return;

    const targetIndex = index < 0 ? options.length - 1 : Math.min(index, options.length - 1);
    options[targetIndex]?.focus();
}

function focusFilterOption(index: number) {
    const options = filterOptionRefs.value.filter(Boolean);
    if (!options.length) return;

    const normalizedIndex = (index + options.length) % options.length;
    options[normalizedIndex]?.focus();
}

function onFilterDropdownKeydown(event: KeyboardEvent) {
    const options = filterOptionRefs.value.filter(Boolean);
    const currentIndex = options.findIndex((option) => option === document.activeElement);

    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeFilterDropdown();
        return;
    }

    if (!options.length || currentIndex < 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        focusFilterOption(currentIndex + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        focusFilterOption(currentIndex - 1);
    } else if (event.key === 'Home') {
        event.preventDefault();
        focusFilterOption(0);
    } else if (event.key === 'End') {
        event.preventDefault();
        focusFilterOption(options.length - 1);
    }
}

function handleClickOutside(event: MouseEvent) {
    const target = event.target as Node | null;
    if (!filterDropdownRef.value || !target) return;

    if (!filterDropdownRef.value.contains(target)) {
        closeFilterDropdown(false);
    }
}

function updateBadgesScrollState() {
    const el = badgeScrollerEl.value;
    badgesCanScrollMore.value = Boolean(el) && el!.scrollWidth - el!.clientWidth - el!.scrollLeft > 1;
}

function scrollBadgesForward() {
    const el = badgeScrollerEl.value;
    el?.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' });
}

useResizeObserver([badgeScrollerEl, badgeScrollerContentEl], updateBadgesScrollState);

onMounted(() => {
    filterDropdownViewMode.value = readUserPreferences().workDetail.filterDropdownViewMode;
    document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => document.removeEventListener('click', handleClickOutside));
</script>
