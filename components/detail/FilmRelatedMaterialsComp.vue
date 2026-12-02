<template>
    <section
        id="film-related-materials"
        class="film-related-materials rounded-lg bg-base-100 p-4 dark:border-gray-700"
        aria-labelledby="film-related-materials-heading"
    >
        <header class="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h3 id="film-related-materials-heading" class="text-base font-semibold leading-6 dark:text-white">
                    {{ $t('filmRelatedMaterials') }}
                </h3>
                <p class="mt-1 text-sm text-base-content/70">
                    {{ $t('filmRelatedMaterialsBrowserDescription') }}
                </p>
                <p class="mt-1 text-xs text-base-content/70" data-testid="translation-notice">
                    {{ $t('filmRelatedMaterialsTranslationNotice') }}
                </p>
            </div>
            <span class="badge badge-sm badge-film-related-materials inline-flex h-5 items-center gap-1.5 px-2 text-xs font-semibold leading-none">
                <Icon name="tabler:archive" class="icon-inline icon-level" aria-hidden="true" />
                {{ totalMaterials }}
            </span>
        </header>

        <div class="film-material-controls mt-4">
            <label class="form-control min-w-0">
                <span class="label pb-1">
                    <span class="label-text text-xs">{{ $t('search') }}</span>
                </span>
                <input
                    v-model.trim="searchText"
                    type="search"
                    class="input input-bordered input-sm w-full"
                    :placeholder="$t('filmRelatedMaterialsSearchPlaceholder')"
                />
            </label>

            <label class="form-control min-w-0">
                <span class="label pb-1">
                    <span class="label-text text-xs">{{ $t('materialType') }}</span>
                </span>
                <select v-model="categoryFilter" class="select select-bordered select-sm w-full">
                    <option value="">{{ $t('allMaterialTypes') }}</option>
                    <option v-for="category in categoryOptions" :key="category" :value="category">
                        {{ $t(category) }}
                    </option>
                </select>
            </label>

            <label class="form-control min-w-0">
                <span class="label pb-1">
                    <span class="label-text text-xs">{{ $t('recordType') }}</span>
                </span>
                <select v-model="typeFilter" class="select select-bordered select-sm w-full">
                    <option value="">{{ $t('allRecordTypes') }}</option>
                    <option v-for="type in typeOptions" :key="type" :value="type">
                        {{ $t(type) }}
                    </option>
                </select>
            </label>

            <label class="form-control min-w-0">
                <span class="label pb-1">
                    <span class="label-text text-xs">{{ $t('institution') }}</span>
                </span>
                <select v-model="issuerFilter" class="select select-bordered select-sm w-full">
                    <option value="">{{ $t('allInstitutions') }}</option>
                    <option v-for="issuer in issuerOptions" :key="issuer.id" :value="issuer.id">
                        {{ issuer.name }}
                    </option>
                </select>
            </label>

            <label class="form-control min-w-0">
                <span class="label pb-1">
                    <span class="label-text text-xs">{{ $t('sortBy') }}</span>
                </span>
                <select v-model="sortMode" class="select select-bordered select-sm w-full">
                    <option value="title-asc">{{ $t('sortTitleAsc') }}</option>
                    <option value="title-desc">{{ $t('sortTitleDesc') }}</option>
                    <option value="newest">{{ $t('sortNewest') }}</option>
                    <option value="oldest">{{ $t('sortOldest') }}</option>
                </select>
            </label>
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div v-if="activeFilterChips.length" class="flex flex-wrap gap-1" :aria-label="$t('selectedFilters')">
                <span
                    v-for="chip in activeFilterChips"
                    :key="chip.key"
                    class="badge badge-outline gap-1"
                >
                    {{ chip.label }}
                    <button
                        type="button"
                        class="btn btn-ghost btn-xs h-auto min-h-0 px-1"
                        :aria-label="`${$t('remove')}: ${chip.label}`"
                        @click="removeMaterialFilter(chip.key)"
                    >
                        &times;
                    </button>
                </span>
                <button type="button" class="btn btn-ghost btn-xs" @click="clearMaterialFilters">
                    {{ $t('clearMaterialFilters') }}
                </button>
            </div>
            <p class="ml-auto text-sm text-base-content/70" role="status">
                {{ filteredMaterials.length }} {{ $t('results') }}
            </p>
        </div>

        <div
            v-if="paginatedMaterials.length"
            class="mt-4 grid gap-3"
            role="list"
            :aria-label="$t('filmRelatedMaterials')"
        >
            <div
                v-for="entry in paginatedMaterials"
                :key="entry.material.handle"
                class="level-stripe level-stripe--film-related-materials grid gap-3 rounded-md border border-base-300 bg-base-100 p-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto]"
                role="listitem"
                :aria-labelledby="getMaterialDomId(entry.material)"
            >
                <div class="material-thumbnail" :aria-label="`${$t('previewLabel')}: ${getPrimaryTitle(entry.material)}`">
                    <img
                        v-if="getPreviewSrc(entry.material)"
                        class="material-thumbnail__image"
                        :src="getPreviewSrc(entry.material)"
                        :alt="entry.material.has_mediaresource?.has_alternative_text || ''"
                        loading="lazy"
                    />
                    <div v-else class="material-thumbnail__placeholder">
                        <Icon name="tabler:photo" class="h-5 w-5" aria-hidden="true" />
                        <span class="mt-1 block text-[11px] leading-tight">
                            {{ $t('materialPreviewUnavailable') }}
                        </span>
                    </div>
                </div>

                <div class="min-w-0">
                    <div class="mb-1 flex flex-wrap items-center gap-1">
                        <span v-if="entry.material.has_record_type" class="badge badge-sm badge-ghost">
                            {{ $t(entry.material.has_record_type) }}
                        </span>
                        <span v-if="entry.material.type" class="badge badge-sm badge-ghost">
                            {{ $t(entry.material.type) }}
                        </span>
                        <span v-if="entry.parentTitle" class="text-xs text-base-content/60">
                            {{ $t('isPartOf') }}: {{ entry.parentTitle }}
                        </span>
                    </div>

                    <h4
                        :id="getMaterialDomId(entry.material)"
                        class="text-sm font-semibold leading-5 dark:text-white mt-2"
                    >
                        {{ getPrimaryTitle(entry.material) }}
                        <span
                            v-if="entry.material.has_primary_title?.type"
                            class="ml-1 align-middle text-[11px] font-normal text-base-content/50"
                        >
                            ({{ $t(entry.material.has_primary_title.type) }})
                        </span>
                    </h4>

                    <dl v-if="getListFacts(entry.material).length" class="mt-3 grid gap-2 text-sm md:grid-cols-2">
                        <div
                            v-for="fact in getListFacts(entry.material)"
                            :key="fact.label"
                            class="min-w-0 rounded-md border border-base-300/70 bg-base-200/45 px-2.5 py-2"
                        >
                            <dt class="flex items-center gap-1 text-[11px] font-semibold uppercase leading-4 text-base-content/60">
                                <Icon :name="fact.icon" class="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{{ fact.label }}</span>
                            </dt>
                            <dd class="mt-1 truncate text-sm leading-5 text-base-content" :title="fact.value">
                                {{ fact.value }}
                            </dd>
                            <dd
                                v-if="fact.untranslated?.length"
                                class="mt-1 text-[11px] italic leading-4 text-base-content/70"
                                data-testid="untranslated-hint"
                            >
                                {{ $t('vocab.untranslated') }}: {{ fact.untranslated.join(', ') }}
                            </dd>
                        </div>
                    </dl>

                    <p v-if="getSubjectNames(entry.material)" class="mt-2 line-clamp-2 text-sm text-base-content/70">
                        <span class="font-medium">{{ $t('subjects') }}:</span>
                        {{ getSubjectNames(entry.material) }}
                    </p>
                </div>

                <a
                    v-if="getLandingPageHref(entry.material)"
                    class="btn btn-ghost btn-sm self-start"
                    :href="getLandingPageHref(entry.material)"
                    target="_blank"
                    rel="noopener noreferrer"
                    :title="$t('openRecord')"
                    :aria-label="`${$t('openRecord')}: ${getPrimaryTitle(entry.material)}`"
                >
                    <Icon name="tabler:external-link" aria-hidden="true" />
                    <span class="sr-only">{{ $t('openRecord') }}</span>
                </a>
            </div>
        </div>

        <div v-else class="alert alert-info mt-4" role="status" :aria-label="$t('noResults')">
            <div>
                <p class="font-semibold">{{ $t('noResults') }}</p>
                <p class="text-sm">{{ $t('noFilmRelatedMaterialsResults') }}</p>
            </div>
        </div>

        <footer class="mt-4 flex flex-col gap-3 text-sm text-base-content/70">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <label class="flex items-center gap-2">
                    <span>{{ $t('rowsPerPage') }}</span>
                    <select v-model.number="pageSize" class="select select-bordered select-xs w-20">
                        <option :value="10">10</option>
                        <option :value="25">25</option>
                        <option :value="50">50</option>
                        <option :value="100">100</option>
                    </select>
                </label>

                <span>{{ pageRangeLabel }}</span>
            </div>

            <nav v-if="totalPages > 1" class="flex justify-center" role="navigation" :aria-label="$t('pagination')">
                <div class="flex flex-wrap items-center justify-center gap-1 my-1">
                    <button
                        type="button"
                        class="btn btn-sm btn-circle btn-primary btn-outline hover:text-white"
                        :disabled="currentPage <= 1"
                        :aria-label="$t('previousPage')"
                        @click="goToPage(currentPage - 1)"
                    >
                        <Icon name="tabler:chevron-left" aria-hidden="true" />
                    </button>

                    <button
                        v-for="page in paginationPageNumbers"
                        :key="page"
                        type="button"
                        class="btn btn-sm btn-circle text-center"
                        :class="page === currentPage
                            ? 'btn-accent text-white!'
                            : 'btn-primary btn-outline hover:text-white'"
                        :aria-current="page === currentPage ? 'page' : undefined"
                        :aria-label="`${$t('page')} ${page}`"
                        @click="goToPage(page)"
                    >
                        {{ page }}
                    </button>

                    <button
                        type="button"
                        class="btn btn-sm btn-circle btn-primary btn-outline hover:text-white"
                        :disabled="currentPage >= totalPages"
                        :aria-label="$t('nextPage')"
                        @click="goToPage(currentPage + 1)"
                    >
                        <Icon name="tabler:chevron-right" aria-hidden="true" />
                    </button>
                </div>
            </nav>
        </footer>
    </section>
</template>

<script setup lang="ts">
import { safeHref } from '~/utils/safeUrl';
import { getFacetIcon } from '~/models/interfaces/manual/IFacetIconMapping';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type {
    DisplayFilmRelatedMaterial,
    FilmRelatedAuthorityResource,
    FilmRelatedPhysicalCharacteristics,
} from '~/composables/useFilmRelatedMaterials';

type DisplayRow = {
    label: string;
    value: string;
    icon: string;
    untranslated?: string[];
};

type MaterialListEntry = {
    material: DisplayFilmRelatedMaterial;
    parentTitle?: string;
};

type FilterChipKey = 'search' | 'category' | 'type' | 'issuer';

const props = defineProps<{
    materials: DisplayFilmRelatedMaterial[];
}>();

const { t } = useI18n();
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

const searchText = ref('');
const categoryFilter = ref('');
const typeFilter = ref('');
const issuerFilter = ref('');
const sortMode = ref<'title-asc' | 'title-desc' | 'newest' | 'oldest'>('title-asc');
const pageSize = ref(10);
const currentPage = ref(1);

const totalMaterials = computed(() => props.materials.length);

const materialEntries = computed<MaterialListEntry[]>(() =>
    props.materials.map((material) => ({
        material,
        parentTitle: material.is_part_of?.[0]?.has_primary_title?.has_name,
    }))
);

const categoryOptions = computed(() =>
    uniqueSorted(materialEntries.value.map((entry) => entry.material.type || ''))
);

const typeOptions = computed(() =>
    uniqueSorted(materialEntries.value.map((entry) => entry.material.has_record_type || ''))
);

// Grouped by ISIL: the data spells the same institution name in different ways.
const issuerOptions = computed(() => {
    const namesById = new Map<string, string>();
    for (const { described_by: describedBy } of props.materials) {
        const id = describedBy?.has_issuer_id;
        if (id && !namesById.has(id)) namesById.set(id, describedBy?.has_issuer_name || id);
    }
    return Array.from(namesById, ([id, name]) => ({ id, name }))
        .sort((a, b) => collator.compare(a.name, b.name));
});

const filteredMaterials = computed<MaterialListEntry[]>(() => {
    const query = searchText.value.trim().toLowerCase();

    return materialEntries.value
        .filter((entry) => {
            const material = entry.material;

            if (categoryFilter.value && material.type !== categoryFilter.value) {
                return false;
            }

            if (typeFilter.value && material.has_record_type !== typeFilter.value) {
                return false;
            }

            if (issuerFilter.value && material.described_by?.has_issuer_id !== issuerFilter.value) {
                return false;
            }

            if (!query) return true;

            return getSearchHaystack(material).includes(query);
        })
        .sort((a, b) => sortMaterials(a.material, b.material));
});

const totalPages = computed(() =>
    Math.max(1, Math.ceil(filteredMaterials.value.length / pageSize.value))
);

const paginatedMaterials = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    return filteredMaterials.value.slice(start, start + pageSize.value);
});

const PAGINATION_WINDOW_SIZE = 5;

const paginationPageNumbers = computed(() => {
    const total = totalPages.value;
    if (total <= PAGINATION_WINDOW_SIZE) {
        return Array.from({ length: total }, (_, index) => index + 1);
    }

    const half = Math.floor(PAGINATION_WINDOW_SIZE / 2);
    let start = Math.max(1, currentPage.value - half);
    const end = Math.min(total, start + PAGINATION_WINDOW_SIZE - 1);
    start = Math.max(1, end - PAGINATION_WINDOW_SIZE + 1);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
});

const pageRangeLabel = computed(() => {
    if (!filteredMaterials.value.length) {
        return `${t('page')} 1 / 1`;
    }

    const start = (currentPage.value - 1) * pageSize.value + 1;
    const end = Math.min(currentPage.value * pageSize.value, filteredMaterials.value.length);
    return `${start}-${end} / ${filteredMaterials.value.length}`;
});

const activeFilterChips = computed(() => {
    const chips: { key: FilterChipKey; label: string }[] = [];
    if (searchText.value) chips.push({ key: 'search', label: searchText.value });
    if (categoryFilter.value) chips.push({ key: 'category', label: t(categoryFilter.value) });
    if (typeFilter.value) chips.push({ key: 'type', label: t(typeFilter.value) });
    const issuer = issuerOptions.value.find((option) => option.id === issuerFilter.value);
    if (issuer) chips.push({ key: 'issuer', label: issuer.name });
    return chips;
});

function getPrimaryTitle(material: DisplayFilmRelatedMaterial): string {
    return material.has_primary_title?.has_name || material.handle;
}

function getMaterialDomId(material: DisplayFilmRelatedMaterial): string {
    const slug = material.handle.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    return `film-related-material-${slug}`;
}

function getPreviewSrc(material: DisplayFilmRelatedMaterial): string | undefined {
    return safeHref(material.has_mediaresource?.has_webresource);
}

function getLandingPageHref(material: DisplayFilmRelatedMaterial): string | undefined {
    return material.has_webresource?.map((url) => safeHref(url)).find(Boolean);
}

// Looks the value up in the existing messages; without an entry it stays as delivered
// and is reported to `untranslated`, so the gap in the schema messages stays visible.
function translateValue(value: string | undefined, untranslated?: string[]): string | undefined {
    if (!value) return undefined;
    const translated = t(value);
    if (translated === value) untranslated?.push(value);
    return translated;
}

function compactJoin(values: Array<string | undefined>): string {
    return values.filter((value): value is string => Boolean(value)).join(', ');
}

function uniqueSorted(values: string[]): string[] {
    return Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
        collator.compare(a, b)
    );
}

function getAuthorityIds(resources: FilmRelatedAuthorityResource[] | undefined, untranslated?: string[]): string {
    return compactJoin((resources || []).map((resource) =>
        resource.category && resource.id
            ? `${translateValue(resource.category, untranslated)}: ${resource.id}`
            : resource.id
    ));
}

function getEventSummary(material: DisplayFilmRelatedMaterial, untranslated?: string[]): string {
    const events = material.has_event || [];
    const values = events.flatMap((event) => [
        translateValue(event.category, untranslated),
        event.has_date,
        ...(event.located_in || []).map((location) => {
            const authorityIds = getAuthorityIds(location.same_as, untranslated);
            return authorityIds && location.has_name
                ? `${location.has_name} (${authorityIds})`
                : location.has_name;
        }),
    ]);
    return compactJoin(values);
}

function getActivitySummary(material: DisplayFilmRelatedMaterial, untranslated?: string[]): string {
    const activities = (material.has_event || []).flatMap((event) => event.has_activity || []);
    const values = activities.map((activity) => {
        const role = translateValue(activity.type, untranslated);
        const agents = compactJoin((activity.has_agent || []).map((agent) => agent.has_name));
        if (role && agents) return `${role}: ${agents}`;
        return role || agents || undefined;
    });
    return compactJoin(values);
}

function getPhysicalValues<K extends 'has_material' | 'has_technique' | 'has_extent'>(
    material: DisplayFilmRelatedMaterial,
    key: K
): NonNullable<FilmRelatedPhysicalCharacteristics[K]> {
    return (material.has_physical_characteristics || []).flatMap(
        (group): unknown[] => group[key] || []
    ) as NonNullable<FilmRelatedPhysicalCharacteristics[K]>;
}

function getPhysicalNames(material: DisplayFilmRelatedMaterial, key: 'has_material' | 'has_technique'): string {
    return compactJoin(getPhysicalValues(material, key).map((resource) => resource.has_name));
}

function getDimensionsSummary(material: DisplayFilmRelatedMaterial, untranslated?: string[]): string {
    const values = getPhysicalValues(material, 'has_extent').map((extent) => {
        const dimension = translateValue(extent.has_dimension, untranslated);
        const value = compactJoin([extent.has_value, translateValue(extent.has_unit, untranslated)]);
        const precision = extent.has_precision ? `~${translateValue(extent.has_precision, untranslated)}` : undefined;
        const valueWithPrecision = compactJoin([value, precision]);
        if (dimension && valueWithPrecision) return `${dimension}: ${valueWithPrecision}`;
        return dimension || valueWithPrecision || undefined;
    });
    return compactJoin(values);
}

function getRelatedWorkIds(material: DisplayFilmRelatedMaterial, untranslated?: string[]): string {
    return getAuthorityIds((material.is_film_related_material_of || []).flatMap((work) =>
        (work.has_identifier || []).filter((identifier) => identifier.category === 'avefi:AVefiResource')
    ), untranslated);
}

// The inventory number is a LocalResource in has_identifier. By decision it is
// not displayed.
function getListFacts(material: DisplayFilmRelatedMaterial): DisplayRow[] {
    const row = (
        label: string,
        icon: string,
        getValue: (untranslated: string[]) => string,
    ): DisplayRow => {
        const untranslated: string[] = [];
        return { label, icon, value: getValue(untranslated), untranslated: Array.from(new Set(untranslated)) };
    };

    return [
        row(t('issuer'), getFacetIcon('has_issuer_name'), () => material.described_by?.has_issuer_name || ''),
        row(t('issuerId'), 'tabler:fingerprint', () => material.described_by?.has_issuer_id || ''),
        row(t('sourceKey'), 'tabler:key', () => compactJoin(material.described_by?.has_source_key || [])),
        row(t('has_access_status'), getFacetIcon('has_access_status'), (untranslated) =>
            translateValue(material.has_access_status, untranslated) || ''),
        row(t('has_object_type'), 'tabler:category', () => compactJoin((material.has_object_type || []).map((type) => type.has_name))),
        row(t('Collection'), 'tabler:folders', () => material.is_part_of_collection?.has_name || ''),
        row(t('event'), getFacetIcon('has_record.has_event'), (untranslated) => getEventSummary(material, untranslated)),
        row(t('contributors'), 'tabler:users-group', (untranslated) => getActivitySummary(material, untranslated)),
        row(t('material'), 'tabler:box', () => getPhysicalNames(material, 'has_material')),
        row(t('technique'), 'tabler:tools', () => getPhysicalNames(material, 'has_technique')),
        row(t('dimensions'), getFacetIcon('has_extent_has_value'), (untranslated) => getDimensionsSummary(material, untranslated)),
        row(t('notes'), 'tabler:notes', () => compactJoin(material.has_note || [])),
        row(t('relatedWork'), 'tabler:link', (untranslated) => getRelatedWorkIds(material, untranslated)),
    ].filter((entry) => entry.value);
}

function getSubjectNames(material: DisplayFilmRelatedMaterial): string {
    return compactJoin((material.has_subject || []).map((subject) => {
        const authorityIds = getAuthorityIds(subject.same_as);
        if (subject.has_name && authorityIds) return `${subject.has_name} (${authorityIds})`;
        return subject.has_name;
    }));
}

function getSearchHaystack(material: DisplayFilmRelatedMaterial): string {
    return [
        material.handle,
        ...(material.has_webresource || []),
        getPrimaryTitle(material),
        material.has_primary_title?.type,
        material.type,
        material.has_record_type,
        material.described_by?.has_issuer_name,
        material.described_by?.has_issuer_id,
        ...(material.described_by?.has_source_key || []),
        getPhysicalNames(material, 'has_material'),
        getPhysicalNames(material, 'has_technique'),
        ...(material.has_note || []),
        // Includes the inventory number, as before; see docs/ux/fbm-concept.md.
        ...(material.has_identifier || [])
            .filter((identifier) => identifier.category === 'avefi:LocalResource')
            .map((identifier) => identifier.id),
        getRelatedWorkIds(material),
        ...((material.has_subject || []).flatMap((subject) => [
            subject.has_name,
            ...(subject.same_as || []).map((resource) => resource.id),
        ])),
        ...getPhysicalValues(material, 'has_extent').flatMap((extent) => [
            extent.has_dimension,
            extent.has_value,
            extent.has_unit,
        ]),
        ...((material.has_event || []).flatMap((event) => [
            event.category,
            event.has_date,
            ...((event.located_in || []).flatMap((location) => [
                location.has_name,
                ...(location.same_as || []).map((resource) => resource.id),
            ])),
            ...((event.has_activity || []).flatMap((activity) => [
                activity.category,
                activity.type,
                ...(activity.has_agent || []).map((agent) => agent.has_name),
            ])),
        ])),
    ].filter(Boolean).join(' ').toLowerCase();
}

function getComparableDate(material: DisplayFilmRelatedMaterial): number {
    const eventDate = material.has_event?.find((event) => event.has_date)?.has_date;
    if (!eventDate) return 0;

    const year = eventDate.match(/\d{4}/)?.[0];
    return year ? Number(year) : 0;
}

function sortMaterials(a: DisplayFilmRelatedMaterial, b: DisplayFilmRelatedMaterial): number {
    if (sortMode.value === 'newest') return getComparableDate(b) - getComparableDate(a);
    if (sortMode.value === 'oldest') return getComparableDate(a) - getComparableDate(b);

    const titleCompare = collator.compare(getPrimaryTitle(a), getPrimaryTitle(b));
    return sortMode.value === 'title-desc' ? -titleCompare : titleCompare;
}

function goToPage(page: number) {
    currentPage.value = Math.min(Math.max(1, page), totalPages.value);
}

function removeMaterialFilter(key: FilterChipKey) {
    if (key === 'search') searchText.value = '';
    if (key === 'category') categoryFilter.value = '';
    if (key === 'type') typeFilter.value = '';
    if (key === 'issuer') issuerFilter.value = '';
}

function clearMaterialFilters() {
    searchText.value = '';
    categoryFilter.value = '';
    typeFilter.value = '';
    issuerFilter.value = '';
}

watch(
    [searchText, categoryFilter, typeFilter, issuerFilter, sortMode, pageSize],
    () => {
        currentPage.value = 1;
    }
);

watch(
    () => filteredMaterials.value.length,
    () => {
        if (currentPage.value > totalPages.value) {
            currentPage.value = totalPages.value;
        }
    }
);
</script>

<style scoped>
.film-related-materials {
    container-type: inline-size;
}

.film-material-controls {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: minmax(0, 1fr);
}

@container (min-width: 36rem) {
    .film-material-controls {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@container (min-width: 56rem) {
    .film-material-controls {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@container (min-width: 80rem) {
    .film-material-controls {
        grid-template-columns: repeat(5, minmax(0, 1fr));
    }
}

.material-thumbnail {
    display: flex;
    width: 6rem;
    height: 6rem;
    min-width: 6rem;
    min-height: 6rem;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border: 1px solid var(--color-base-300);
    border-radius: .25rem;
    background: var(--color-base-200);
    color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
}

.material-thumbnail__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.material-thumbnail__placeholder {
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0.5rem;
    text-align: center;
}

</style>
