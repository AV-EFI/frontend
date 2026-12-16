<template>
    <div class="work-detail-shell relative">
        <transition name="work-summary-bar">
            <aside
                v-if="showNavbarProductionSummary"
                class="work-production-summary fixed inset-x-0 z-25 border-b border-work/50 bg-base-100/95 shadow-sm backdrop-blur"
                :style="navbarSummaryStyle"
                :aria-label="$t('workEvents')"
            >
                <div class="work-production-summary__inner mx-auto w-full max-w-5xl px-4 py-2 text-sm 2xl:px-6">
                    <p class="work-production-summary__title text-sm font-semibold text-base-content">
                        {{ workSummaryTitle }}
                    </p>
                    <dl class="work-production-summary__context">
                        <div
                            v-for="row in workContextRows"
                            :key="row.key"
                            class="work-production-summary__row"
                            :class="{ 'work-production-summary__row--wide': row.key === 'place' }"
                        >
                            <dt class="work-production-summary__label text-xs font-medium text-base-content/60">
                                <Icon :name="row.icon" class="icon-inline" aria-hidden="true" />
                                <span>{{ row.label }}</span>
                            </dt>
                            <dd class="work-production-summary__value text-sm text-base-content" :title="row.value">
                                {{ row.value }}
                            </dd>
                        </div>
                    </dl>
                </div>
            </aside>
        </transition>

        <!-- Mobile drawer for tree-view (left) -->
        <div class="drawer fixed inset-0 z-50 lg:hidden order-1" v-if="drawerOpen">
            <div class="drawer-overlay bg-black bg-opacity-40" @click="drawerOpen = false"></div>
            <div class="drawer-side fixed left-0 top-0 w-72 h-full bg-base-200 shadow-xl overflow-y-auto">
                <button type="button" class="btn btn-sm btn-circle absolute top-4 right-4" @click="drawerOpen = false"
                        :aria-label="`${$t('close')} ${$t('workNavigation')}`"
                        :title="`${$t('close')} ${$t('workNavigation')}`">
                    <Icon name="tabler-x" aria-hidden="true" />
                </button>
                <div class="border-b border-base-300 p-4 pr-12">
                    <p class="text-xs font-medium uppercase text-base-content/60">{{ $t('workNavigation') }}</p>
                    <p class="mt-2 line-clamp-2 text-sm font-semibold">
                        {{ mir?.has_primary_title?.has_name ?? dataObject?.compound_record?._source?.handle }}
                    </p>
                </div>
                <nav id="work-navigation-drawer" :aria-label="$t('workNavigation')" class="max-h-[calc(100vh-8rem)] overflow-y-auto p-2">
                    <DetailWorkNavigationMenu
                        :items="workNavigationItems"
                        @select="scrollToId($event); drawerOpen = false"
                    />
                </nav>
            </div>
        </div>

        <!-- Mobile drawer button -->
        <div class="fixed top-4 left-4 z-20 lg:hidden order-0">
            <button class="btn btn-primary btn-circle" @click="drawerOpen = true"
                    :aria-label="`${$t('openMenu')}: ${$t('workNavigation')}`"
                    :aria-controls="'work-navigation-drawer'"
                    :aria-expanded="drawerOpen ? 'true' : 'false'">
                <Icon name="tabler-list-tree" aria-hidden="true" />
            </button>
        </div>

        <div class="work-detail-layout lg:flex lg:items-start lg:gap-4">
            <transition name="slide-sidebar">
                <aside
                    v-if="desktopDrawerOpen"
                    class="work-navigation-sidebar hidden lg:block w-72 shrink-0"
                >
                    <div class="sticky top-[calc(var(--header-height,4rem)+1rem)] flex max-h-[calc(100vh-var(--header-height,4rem)-2rem)] flex-col overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                        <div class="border-b border-base-300 p-4 pr-12">
                            <button
                                type="button"
                                class="btn btn-sm btn-circle absolute right-3 top-3"
                                :aria-label="`${$t('close')} ${$t('workNavigation')}`"
                                :title="`${$t('close')} ${$t('workNavigation')}`"
                                @click="setWorkNavigationVisible(false)"
                            >
                                <Icon name="tabler:x" aria-hidden="true" />
                            </button>
                            <p class="text-xs font-medium uppercase text-base-content/60">{{ $t('workNavigation') }}</p>
                            <p class="mt-2 line-clamp-2 text-sm font-semibold">
                                {{ mir?.has_primary_title?.has_name ?? dataObject?.compound_record?._source?.handle }}
                            </p>
                        </div>
                        <nav id="work-navigation-desktop-menu" :aria-label="$t('workNavigation')" class="min-h-0 flex-1 overflow-y-auto p-2">
                            <DetailWorkNavigationMenu :items="workNavigationItems" @select="scrollToId" />
                        </nav>
                    </div>
                </aside>
            </transition>

            <!-- Main content (right) -->
            <div class="work-level-area level-stripe level-stripe--work min-w-0 flex-1 pl-3 pr-1 lg:pl-4">
                <section v-if="mir"
                         :id="dataObject?.compound_record?._source?.handle || undefined"
                         :aria-labelledby="'work-details-heading'">
                    <h2 id="work-details-heading" class="sr-only">
                        {{ `${$t('detailsFor')} ${mir?.has_primary_title?.has_name ?? ''}` }}
                    </h2>
                    <!-- MOBILE-ONLY TOGGLE (does not affect desktop) -->
                    <div id="work-details-toggle" class="md:hidden mb-2">
                        <button type="button" class="btn btn-lg btn-outline w-full justify-between"
                                :aria-expanded="mirExpanded ? 'true' : 'false'" :aria-controls="mirPanelId"
                                @click="mirExpanded = !mirExpanded">
                            <span class="truncate text-sm">
                                {{ $t('detailsFor') }} {{ mir?.has_primary_title?.has_name ?? '' }}
                            </span>
                            <span v-if="mirExpanded" :title="$t('collapse')">
                                <Icon name="tabler:chevron-up" aria-hidden="true" />
                            </span>
                            <span v-else :title="$t('expand')">
                                <Icon name="tabler:chevron-down" aria-hidden="true" />
                            </span>
                        </button>
                    </div>

                    <!-- ONLY THIS CONTENT COLLAPSES ON MOBILE -->
                    <div :id="mirPanelId" v-show="!isMobile || mirExpanded">
                        <!-- ✅ REAL DOM ANCHOR (template slot cannot carry an id) -->
                        <div class="hidden lg:flex mb-3">
                            <button
                                type="button"
                                class="work-navigation-toggle btn btn-sm btn-outline"
                                :title="$t('toggleNavigation')"
                                :aria-expanded="desktopDrawerOpen ? 'true' : 'false'"
                                aria-controls="work-navigation-desktop-menu"
                                @click="setWorkNavigationVisible(!desktopDrawerOpen)"
                            >
                                <Icon :name="desktopDrawerOpen ? 'tabler:layout-sidebar-left-collapse' : 'tabler:layout-sidebar-left-expand'" class="h-4 w-4" aria-hidden="true" />
                                <span>{{ $t('workNavigation') }}</span>
                            </button>
                        </div>
                    </div>
                    <!-- Production + side-rail collapse individually on mobile (same condition as
                         above); Manifestations is a third grid item that never collapses, and is
                         placed in its own grid-template-area so its row starts right after Production's
                         actual content height, instead of waiting for the (often much taller) side-rail. -->
                    <div class="work-detail-content-grid">
                        <div v-show="!isMobile || mirExpanded" class="work-detail-main-col min-w-0">
                            <!-- 01–04 + 06–09: handled inside TopLevelComp -->
                            <DetailWorkVariantTopLevelComp v-model="mir"
                                                           :handle="dataObject?.compound_record?._source?.handle ?? ''"
                                                           :es-timestamp="String(dataObject?.compound_record?._source?.['@timestamp'] ?? '')"
                                                           :order-key="'08-06-2025'" :hide-second-handle="true"
                                                           :swap-years-and-places="true" />
                            <!-- 05 Produktions-Events -->
                            <DetailHasEventComp v-if="Array.isArray(mir?.has_event) && mir.has_event.length > 0"
                                                v-model="mir.has_event"
                                                root-id="work-events"
                                                :event-ids="mir.has_event.map((_, idx) => `event-${idx}`)" />

                        </div>

                        <div v-show="!isMobile || mirExpanded" class="work-detail-side-rail min-w-0">
                            <!-- 03/04 References & Work Relations (GND, Filmportal, etc. / same_as, is_part_of) -->
                            <div
                                v-if="hasReferencesAndWorkRelations"
                                class="mb-2 grid grid-cols-1 gap-3 rounded-lg border border-base-300 p-4"
                                role="region"
                                :aria-label="$t('referencesAndWorkRelations')"
                            >
                                <header class="flex flex-col gap-1">
                                    <h3 id="references-work-relations" class="text-base font-semibold leading-6 truncate dark:text-white">
                                        {{ $t('referencesAndWorkRelations') }}
                                    </h3>
                                </header>

                                <div
                                    v-if="workSameAs.length"
                                    class="rounded-md"
                                    role="region"
                                    :aria-label="`${$t('same_as')}`"
                                >
                                    <div
                                        v-for="sas in workSameAs"
                                        :key="sas?.id"
                                        role="group"
                                        :aria-label="`${$t('same_as')} ${$t(sas?.category)}`"
                                        class="flex min-h-8 items-start gap-2"
                                    >
                                        <div class="min-w-0 grow">
                                            <MicroLabelComp
                                                :label-text="sas?.category"
                                                :translate-key="true"
                                            />
                                            <p
                                                data-testid="work-reference-label"
                                                class="mt-1 truncate text-sm leading-5 text-base-content"
                                                :title="sameAsDisplayLabel(sas)"
                                            >
                                                {{ sameAsDisplayLabel(sas) }}
                                            </p>
                                        </div>
                                        <DetailSameAsComp
                                            :same-as-data="[sas]"
                                            type="work"
                                            class="shrink-0 text-sm"
                                        />
                                    </div>
                                </div>

                                <!-- (Optional) Episode/Teil-Indikator? -> is_part_of -->
                                <div
                                    v-if="workIsPartOf.length"
                                    role="region"
                                    :aria-label="$t('isPartOf')"
                                >
                                    <MicroLabelComp label-text="isPartOf" />
                                    <ul>
                                        <li v-for="ipo in workIsPartOf" :key="ipo?.id" class="min-w-0">
                                            <router-link
                                                target="_blank"
                                                rel="noopener"
                                                :to="`/res/${(ipo?.id || '')}`"
                                                class="link link-primary block truncate"
                                                :title="`${ipo?.id} (${ $t(ipo?.category) })`"
                                                :aria-label="`${ipo?.id} (${ $t(ipo?.category) })`"
                                            >
                                                {{ ipo?.id }}&nbsp;({{ $t(ipo?.category) }})
                                            </router-link>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <!-- 05 Alternative Titel -->
                            <div
                                v-if="Array.isArray(mir?.has_alternative_title) && mir.has_alternative_title.length"
                                id="alternative-titles"
                                class="mb-2 grid grid-cols-1 gap-3 rounded-lg border border-base-300 p-4"
                                role="region"
                                :aria-label="$t('AlternativeTitles')"
                            >
                                <DetailKeyActionRowsComp
                                    :key-label="$t('AlternativeTitles')"
                                    :values="mir.has_alternative_title"
                                    same-as-type="work"
                                    :show-count="true"
                                    :initial-visible="6"
                                />
                            </div>

                            <!-- 10 Genre -->
                            <div
                                v-if="hasGenre"
                                id="genre"
                                class="mb-2 grid grid-cols-1 gap-3 rounded-lg border border-base-300 p-4"
                                role="region"
                                :aria-label="$t('avefi:Genre')"
                            >
                                <DetailKeyActionRowsComp
                                    :key-label="$t('avefi:Genre')" :values="mir.has_genre"
                                    same-as-type="genre" facet-attribute="has_genre_has_name"
                                    :show-count="true" :initial-visible="6" />
                            </div>

                            <!-- 11 Schlagwort -->
                            <div
                                v-if="hasSubjects"
                                id="subjects"
                                class="mb-2 grid grid-cols-1 gap-3 rounded-lg border border-base-300 p-4"
                                role="region"
                                :aria-label="$t('avefi:Subject')"
                            >
                                <DetailKeyActionRowsComp
                                    :key-label="$t('avefi:Subject')" :values="workSubjects"
                                    same-as-type="subject" facet-attribute="subjects"
                                    :show-count="true" :initial-visible="8" />
                            </div>
                        </div>

                        <!-- Manifestations and film-related materials block: a third grid item
                                 (never mobile-collapsed) so its row starts right after the main
                                 column's own content, not after the side-rail's. -->
                        <section v-if="hasCollectionTabs" id="manifestations" class="work-detail-manifestations-col" aria-labelledby="collection-tabs-heading">
                            <div class="mt-4 md:ml-2">
                                <hr class="my-2 col-span-full" />
                                <h3 id="collection-tabs-heading" class="sr-only">
                                    {{ $t('manifestationsAndFilmRelatedMaterials') }}
                                </h3>

                                <!-- daisyUI radio tabs: the panels sit between the inputs, so the container cannot be a
                                     role="tablist". The inputs stay a native radio group, the panels labelled regions. -->
                                <div class="tabs tabs-lift">
                                    <input
                                        v-if="manifestations.length > 0"
                                        id="manifestations-tab"
                                        v-model="activeDetailTab"
                                        type="radio"
                                        name="work-detail-tabs"
                                        value="manifestations"
                                        class="tab"
                                        :aria-label="`${$t('manifestations')} (${manifestations.length})`"
                                        aria-controls="manifestations-panel"
                                        @click="setDetailTab('manifestations')"
                                        @change="setDetailTab('manifestations')"
                                    />

                                    <div
                                        v-if="manifestations.length > 0"
                                        id="manifestations-panel"
                                        class="level-stripe level-stripe--manifestation tab-content border-base-300 bg-base-100 p-3 md:p-4"
                                        role="region"
                                        aria-labelledby="manifestations-tab"
                                    >
                                        <header class="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h3 id="manifestations-heading" class="text-base font-semibold leading-6 dark:text-white">
                                                    {{ $t("manifestations") }}
                                                </h3>
                                                <!-- Keeps search engines from using this general definition as a work's snippet. -->
                                                <div data-nosnippet>
                                                    <p class="mt-1 text-sm text-base-content/70">
                                                        {{ $t('tooltip.manifestation') }}
                                                    </p>
                                                </div>
                                            </div>
                                        </header>

                                        <DetailManifestationFilterComp
                                            :suggestions="suggestions"
                                            :selected="selectedSuggestions"
                                            :result-count="filteredManifestations.length"
                                            @toggle="toggleSuggestion"
                                            @remove="removeSuggestion"
                                        />

                                        <ClientOnly>
                                            <div
                                                v-if="filteredManifestations.length === 0"
                                                class="alert alert-info mt-3"
                                                role="status"
                                                :aria-label="$t('noResults')"
                                            >
                                                <div>
                                                    <p class="font-semibold">{{ $t('noResults') }}</p>
                                                    <p class="text-sm">{{ $t('tryClearingFiltersOrQuery') }}</p>
                                                </div>
                                            </div>
                                            <DetailManifestationListComp v-else v-model="filteredManifestations" />
                                        </ClientOnly>
                                    </div>

                                    <input
                                        v-if="hasFilmRelatedMaterials"
                                        id="film-related-materials-tab"
                                        v-model="activeDetailTab"
                                        type="radio"
                                        name="work-detail-tabs"
                                        value="filmRelatedMaterials"
                                        class="tab"
                                        :aria-label="`${$t('filmRelatedMaterials')} (${filmRelatedMaterialCount})`"
                                        aria-controls="film-related-materials-panel"
                                        @click="setDetailTab('filmRelatedMaterials')"
                                        @change="setDetailTab('filmRelatedMaterials')"
                                    />

                                    <div
                                        v-if="hasFilmRelatedMaterials"
                                        id="film-related-materials-panel"
                                        class="level-stripe level-stripe--film-related-materials tab-content border-base-300 bg-base-100 p-3 md:p-4"
                                        role="region"
                                        aria-labelledby="film-related-materials-tab"
                                    >
                                        <DetailFilmRelatedMaterialsComp :materials="filmRelatedMaterials" />
                                    </div>
                                </div>
                            </div>
                        </section>

                        <div v-else-if="parts" class="work-detail-manifestations-col">
                            <ViewsWorkViewCompParts class="mt-4" :parts="parts"
                                                    :handle="dataObject?.compound_record?._source?.handle" />
                        </div>

                        <div v-else class="work-detail-manifestations-col ml-2 alert alert-warning alert-outline text-white max-w-96 mt-4" role="alert"
                             :aria-label="$t('noManifestations')">
                            <MicroIconTextComp icon-name="tabler:mood-empty" text="noManifestations" />
                        </div>
                    </div>
                </section>

                <div v-else>
                    <pre>{{ mir }}</pre>
                </div>

                <!-- 12 Letzte Bearbeitung -->
                <div v-if="dataObject?.compound_record?._source?.['@timestamp']" id="last-edit" class="w-full m-4 justify-center items-center">
                    <DetailKeyValueComp class="col-span-full mx-auto" keytxt="lastedit" :clip="false"
                                        :valtxt="formatTimestamp(dataObject.compound_record._source['@timestamp'], locale)" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from "vue";
import type { IAVefiManifestation } from "~/models/interfaces/generated/IAVefiManifestation";
import type { IAVefiItem } from "~/models/interfaces/generated/IAVefiItem";
import type {
    WorkVariant,
    AuthorityResource,
    MovingImageResource,
    GeographicName,
    Subject,
} from "~/models/interfaces/schema/avefi_schema_type_utils";
import type { Part } from './WorkViewCompParts.vue';
import { useLocalizedPlaceLabel } from '~/composables/useLocalizedPlaceLabel';
import DetailManifestationFilterComp from '~/components/detail/ManifestationFilterComp.vue';
import DetailWorkNavigationMenu, { type WorkNavigationItem } from '~/components/detail/WorkNavigationMenu.vue';
import { useManifestationFilter } from '~/composables/useManifestationFilter';
import { useProductionSummaryBar } from '~/composables/useProductionSummaryBar';
import { uniqueValues } from '~/utils/facetValues';
import { formatTimestamp } from '~/utils/formatTimestamp';
import { agentNames, DIRECTOR_TYPES } from '~/utils/recordAgents';
import { useFilmRelatedMaterials } from '~/composables/useFilmRelatedMaterials';
import { patchUserPreferences, readUserPreferences } from '~/utils/userPreferences';

const { t, locale } = useI18n();
const { getLocalizedPlaceLabel } = useLocalizedPlaceLabel();

// Enable hash navigation for manifestations and items
useHash();

// Generated interfaces are missing the nested collection field the ES response
// actually returns, so it's added back on here rather than hand-modelling the wrapper.
type Item = IAVefiItem;
type Manifestation = IAVefiManifestation & { items?: Item[] };
type DetailTab = 'manifestations' | 'filmRelatedMaterials';
type WorkContextRow = {
    key: string;
    label: string;
    value: string;
    icon: string;
};
const desktopDrawerOpen = ref(true);
const props = defineProps({
    handle: {
        type: String,
        default: '',
    },
    requestedHandle: {
        type: String,
        default: '',
    },
    enableFilmrelated: {
        type: Boolean,
        default: false,
    }
});

const dataJson = defineModel({ type: Object, required: true });

// Shape of the ES compound-record wrapper this component actually reads; the
// generated IAVefiWorkVariant is missing `manifestations`, so this is hand-modelled
// against real usage instead.
interface WorkVariantSource {
    handle?: string;
    creators?: string[];
    directors_or_editors?: string[];
    '@timestamp'?: number;
    has_record?: WorkVariant;
    parts?: Part[];
    manifestations?: Manifestation[];
}
interface DataObject {
    handle?: string;
    compound_record?: {
        _source?: WorkVariantSource;
    };
}

const dataObject = (dataJson.value ?? {}) as DataObject;

// WorkVariant (optional)
const mir = (dataObject?.compound_record?._source?.has_record ?? null) as WorkVariant | null;
// Array of sibling work-variant parts (e.g. episodes of a serial)
const parts = dataObject?.compound_record?._source?.parts ?? null;

// Manifestations (optional)
const manifestations = ref<Manifestation[]>(
    Array.isArray(dataObject?.compound_record?._source?.manifestations)
        ? dataObject.compound_record._source.manifestations
        : []
);

const workVariantHandle = computed(() =>
    String(dataObject?.compound_record?._source?.handle || props.handle || '')
);

const { data: filmRelatedMaterials } = useFilmRelatedMaterials(
    () => workVariantHandle.value,
    () => props.enableFilmrelated
);
const filmRelatedMaterialCount = computed(() => filmRelatedMaterials.value.length);

const hasFilmRelatedMaterials = computed(() => filmRelatedMaterialCount.value > 0);

const totalItemCount = computed(() =>
    manifestations.value.reduce(
        (count, manifestation) => count + (Array.isArray(manifestation?.items) ? manifestation.items.length : 0),
        0
    )
);

const hasCollectionTabs = computed(() => manifestations.value.length > 0 || hasFilmRelatedMaterials.value);
const activeDetailTab = ref<DetailTab>(manifestations.value.length > 0 ? 'manifestations' : 'filmRelatedMaterials');

function setDetailTab(tab: DetailTab) {
    activeDetailTab.value = tab;
}

const {
    suggestions,
    selectedSuggestions,
    filteredManifestations,
    toggleSuggestion,
    removeSuggestion,
} = useManifestationFilter<Manifestation>(manifestations);

function setWorkNavigationVisible(visible: boolean) {
    desktopDrawerOpen.value = visible;
    patchUserPreferences({ workDetail: { navigationVisible: visible } });
}

// Mobile collapse state
const mirExpanded = ref(false);
const mirPanelId = "mir-panel";

// Make isMobile reactive
const isMobile = ref(false);
let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;
const { productionInfoOutOfSight, navbarSummaryTop } = useProductionSummaryBar([mirExpanded, isMobile, activeDetailTab]);

// Mobile navigation drawer
const drawerOpen = ref(false);

const workSameAs = computed<AuthorityResource[]>(() => Array.isArray(mir?.same_as) ? mir.same_as : []);
const workIsPartOf = computed<MovingImageResource[]>(() => Array.isArray(mir?.is_part_of) ? mir.is_part_of : []);

const hasReferencesAndWorkRelations = computed(() =>
    workSameAs.value.length > 0 || workIsPartOf.value.length > 0
);

const hasAlternativeTitles = computed(() =>
    Array.isArray(mir?.has_alternative_title) && mir.has_alternative_title.length > 0
);
const hasGenre = computed(() => Array.isArray(mir?.has_genre) && mir.has_genre.length > 0);
const hasSubjects = computed(() => Array.isArray(mir?.has_subject) && mir.has_subject.length > 0);
// WorkVariant.has_subject is generated as CategorizedThing[] (just { category }), but real
// records carry the fuller Subject shape (has_name, same_as, ...) that DetailKeyActionRowsComp needs.
const workSubjects = computed<Subject[]>(() => (mir?.has_subject ?? []) as Subject[]);

async function scrollToId(id: string) {
    if (!import.meta.client) return;

    syncDetailTabToId(id);

    await nextTick();

    const target = document.getElementById(id);
    const nextUrl = `${window.location.pathname}${window.location.search}#${id}`;

    if (target) {
        const scrollRoot = document.scrollingElement;
        const absoluteTop = window.scrollY + target.getBoundingClientRect().top;
        const targetTop = Math.max(absoluteTop - window.innerHeight * 0.35, 0);

        if (scrollRoot?.scrollTo) {
            scrollRoot.scrollTo({ top: targetTop, behavior: 'smooth' });
        } else {
            window.scrollTo({ top: targetTop, behavior: 'smooth' });
        }
    }

    if (window.location.hash === `#${id}`) {
        window.dispatchEvent(new Event('hashchange'));
        return;
    }

    window.history.replaceState(window.history.state, '', nextUrl);
    window.dispatchEvent(new Event('hashchange'));
}

function getManifestationAnchorId(manifestation: Manifestation, index: number) {
    return manifestation?.handle?.trim() || `manifestation-${index}`;
}

function getItemAnchorId(item: Item, manifestationIndex: number, itemIndex: number) {
    return item?.handle?.trim() || `item-${manifestationIndex}-${itemIndex}`;
}

function findTargetIdForRequestedHandle(handle: string) {
    const normalizedHandle = handle.trim();
    if (!normalizedHandle) return '';

    for (let idx = 0; idx < manifestations.value.length; idx++) {
        const manifestation = manifestations.value[idx];
        if (!manifestation) continue;
        if (manifestation.handle === normalizedHandle) {
            return getManifestationAnchorId(manifestation, idx);
        }

        const items = Array.isArray(manifestation.items) ? manifestation.items : [];
        for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
            const item = items[itemIndex];
            if (item && item.handle === normalizedHandle) {
                return getItemAnchorId(item, idx, itemIndex);
            }
        }
    }

    return '';
}

function syncHashToRequestedHandle() {
    if (!import.meta.client) return;

    const requestedHandle = props.requestedHandle?.trim();
    const currentWorkHandle = dataObject?.compound_record?._source?.handle?.trim();
    if (!requestedHandle || requestedHandle === currentWorkHandle) return;
    if (window.location.hash) return;

    const targetId = findTargetIdForRequestedHandle(requestedHandle);
    if (!targetId) return;

    const nextUrl = `${window.location.pathname}${window.location.search}#${requestedHandle}`;
    window.history.replaceState(window.history.state, '', nextUrl);
    window.dispatchEvent(new Event('hashchange'));
}

const workEvents = computed(() => Array.isArray(mir?.has_event) ? mir.has_event : []);
const hasWorkEvents = computed(() => workEvents.value.length > 0);
const productionEvent = computed(() => {
    const events = Array.isArray(mir?.has_event) ? mir.has_event : [];
    return events.find((event) => event?.category === 'avefi:ProductionEvent') || events[0] || null;
});

const workProductionPlaces = computed(() => {
    const places = Array.isArray(productionEvent.value?.located_in) ? productionEvent.value.located_in : [];
    return uniqueValues(places.map((place: GeographicName) => getLocalizedPlaceLabel(place)).filter(Boolean));
});

const workProductionYear = computed(() => {
    const value = productionEvent.value?.has_date;
    return typeof value === 'string' ? value.trim() : '';
});

const workDirectors = computed(() => {
    const source = dataObject?.compound_record?._source || {};
    const topLevelDirectors = Array.isArray(source.creators) && source.creators.length
        ? source.creators
        : source.directors_or_editors;

    if (Array.isArray(topLevelDirectors) && topLevelDirectors.length > 0) {
        return uniqueValues(topLevelDirectors.map((director) => String(director || '')));
    }

    return uniqueValues(agentNames(mir?.has_event, 'avefi:DirectingActivity', DIRECTOR_TYPES));
});

const workContextRows = computed<WorkContextRow[]>(() => [
    {
        key: 'place',
        label: t('place'),
        value: workProductionPlaces.value.join(', '),
        icon: 'tabler:map-pin',
    },
    {
        key: 'productionyear',
        label: t('productionyear'),
        value: workProductionYear.value,
        icon: 'tabler:calendar-event',
    },
    {
        key: 'director',
        label: t('directors'),
        value: workDirectors.value.join(', '),
        icon: 'tabler:chair-director',
    },
].filter((row) => row.value));

const workSummaryTitle = computed(() =>
    String(mir?.has_primary_title?.has_name || dataObject?.compound_record?._source?.handle || '').trim()
);

function sameAsDisplayLabel(sameAs: AuthorityResource | null | undefined): string {
    const authority = t(sameAs?.category || '');
    const title = workSummaryTitle.value;

    if (!title) return authority;
    return t('workReferenceAtAuthority', { title, authority });
}

const showNavbarProductionSummary = computed(() =>
    workContextRows.value.length > 0 && productionInfoOutOfSight.value
);

const navbarSummaryStyle = computed(() => ({
    top: navbarSummaryTop.value,
}));

const productionNavigationLabel = computed(() => {
    const firstEventCategory = workEvents.value[0]?.category;
    if (firstEventCategory) return t(firstEventCategory);
    return t('workEvents');
});

const workNavigationItems = computed<WorkNavigationItem[]>(() => {
    const items: WorkNavigationItem[] = [];

    if (hasReferencesAndWorkRelations.value) {
        items.push({
            id: 'references-work-relations',
            label: t('referencesAndWorkRelations'),
            icon: 'tabler:link',
            kind: 'work',
        });
    }

    if (hasAlternativeTitles.value) {
        items.push({
            id: 'alternative-titles',
            label: t('AlternativeTitles'),
            icon: 'tabler:language',
            count: mir?.has_alternative_title?.length || undefined,
            kind: 'work',
        });
    }

    if (hasGenre.value) {
        items.push({
            id: 'genre',
            label: t('avefi:Genre'),
            icon: 'tabler:tags',
            kind: 'work',
        });
    }

    if (hasSubjects.value) {
        items.push({
            id: 'subjects',
            label: t('avefi:Subject'),
            icon: 'tabler:tags',
            kind: 'work',
        });
    }

    if (hasWorkEvents.value) {
        items.push({
            id: 'work-events',
            label: productionNavigationLabel.value,
            icon: 'tabler:building-factory',
            count: workEvents.value.length || undefined,
            kind: 'work',
        });
    }

    if (manifestations.value.length > 0) {
        items.push({
            id: 'manifestations',
            label: t('manifestations'),
            icon: 'tabler:stack-middle',
            count: manifestations.value.length,
            description: totalItemCount.value ? `${totalItemCount.value} ${t('items')}` : undefined,
            kind: 'collection',
        });
    }

    if (hasFilmRelatedMaterials.value) {
        items.push({
            id: 'film-related-materials',
            label: t('filmRelatedMaterials'),
            icon: 'tabler:archive',
            count: filmRelatedMaterialCount.value,
            kind: 'collection',
        });
    }

    return items;
});

function isManifestationAnchor(id: string): boolean {
    if (id === 'manifestations') return true;

    for (let idx = 0; idx < filteredManifestations.value.length; idx++) {
        const manifestation = filteredManifestations.value[idx];
        if (!manifestation) continue;
        if (getManifestationAnchorId(manifestation, idx) === id) return true;

        const items = Array.isArray(manifestation.items) ? manifestation.items : [];
        for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
            const item = items[itemIndex];
            if (item && getItemAnchorId(item, idx, itemIndex) === id) return true;
        }
    }

    return false;
}

function syncDetailTabToId(id: string) {
    if (id === 'film-related-materials' && hasFilmRelatedMaterials.value) {
        activeDetailTab.value = 'filmRelatedMaterials';
        return;
    }

    if (isManifestationAnchor(id) && manifestations.value.length > 0) {
        activeDetailTab.value = 'manifestations';
    }
}

function syncDetailTabToHash() {
    if (!import.meta.client) return;

    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    if (!hashId) return;

    syncDetailTabToId(hashId);
}

onMounted(() => {
    if (typeof window !== 'undefined') {
        const userPreferences = readUserPreferences();
        desktopDrawerOpen.value = userPreferences.workDetail.navigationVisible;

        mediaQuery = window.matchMedia("(max-width: 767px)");
        isMobile.value = mediaQuery.matches;

        mediaListener = (e: MediaQueryListEvent) => {
            isMobile.value = e.matches;
        };

        if (mediaQuery.addEventListener) mediaQuery.addEventListener("change", mediaListener);
        else mediaQuery.addListener(mediaListener);

        window.addEventListener("hashchange", syncDetailTabToHash);
        syncDetailTabToHash();

        nextTick(() => {
            syncHashToRequestedHandle();
        });
    }
});

watch(
    [filteredManifestations, hasFilmRelatedMaterials],
    async () => {
        if (!import.meta.client) return;
        await nextTick();
        syncHashToRequestedHandle();
    }
);

watch(
    [() => manifestations.value.length, hasFilmRelatedMaterials],
    () => {
        if (activeDetailTab.value === 'manifestations' && manifestations.value.length === 0 && hasFilmRelatedMaterials.value) {
            activeDetailTab.value = 'filmRelatedMaterials';
        }

        if (activeDetailTab.value === 'filmRelatedMaterials' && !hasFilmRelatedMaterials.value && manifestations.value.length > 0) {
            activeDetailTab.value = 'manifestations';
        }
    },
    { immediate: true }
);

onUnmounted(() => {
    window.removeEventListener("hashchange", syncDetailTabToHash);

    if (mediaQuery && mediaListener) {
        if (mediaQuery.removeEventListener) mediaQuery.removeEventListener("change", mediaListener);
        else mediaQuery.removeListener(mediaListener);
    }
});
</script>

<style scoped>
.work-production-summary__inner {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.25rem 1rem;
}

.work-production-summary__title {
    min-width: 0;
    max-width: 28rem;
    flex: 1 1 18rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.work-production-summary__context {
    display: flex;
    min-width: 0;
    flex: 0 1 auto;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.25rem 1.5rem;
    margin: 0;
}

.work-production-summary__row {
    display: flex;
    min-width: 0;
    max-width: 100%;
    flex: 0 1 auto;
    align-items: flex-start;
    gap: 0.25rem;
}

.work-production-summary__label {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 0.25rem;
    line-height: 1.25rem;
}

.work-production-summary__value {
    min-width: 0;
    flex: 1 1 auto;
    margin: 0;
    overflow-wrap: anywhere;
    line-height: 1.25rem;
}

@media (max-width: 48rem) {
    .work-production-summary__title,
    .work-production-summary__context {
        flex-basis: 100%;
    }
}

.work-detail-content-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
}

.work-detail-side-rail {
    align-self: start;
}

/* Below 1280px there's no grid-template-areas, so the three items just stack
   in DOM order (main, sidebar, manifestations) in a single implicit column. */
@media (min-width: 1280px) {
    .work-detail-content-grid {
        grid-template-columns: minmax(0, 1fr) minmax(12rem, 16rem);
        /* The side-rail spans both rows so its own height never forces the
           main column's row to grow, which used to push the manifestations
           row far below the (often much shorter) production/crew content. */
        grid-template-areas:
            "main sidebar"
            "manifestations sidebar";
    }

    .work-detail-main-col {
        grid-area: main;
    }

    .work-detail-side-rail {
        grid-area: sidebar;
    }

    .work-detail-manifestations-col {
        grid-area: manifestations;
    }
}

@media (min-width: 1536px) {
    .work-detail-content-grid {
        grid-template-columns: minmax(0, 1fr) minmax(14rem, 18rem);
    }
}

.work-summary-bar-enter-active,
.work-summary-bar-leave-active {
    transition: opacity 180ms ease, transform 180ms ease;
}

.work-summary-bar-enter-from,
.work-summary-bar-leave-to {
    opacity: 0;
    transform: translateY(-0.5rem);
}

.work-summary-bar-enter-to,
.work-summary-bar-leave-from {
    opacity: 1;
    transform: translateY(0);
}

.slide-sidebar-enter-active,
.slide-sidebar-leave-active {
    overflow: hidden;
    transition: width 180ms ease, opacity 180ms ease;
}

.slide-sidebar-enter-from,
.slide-sidebar-leave-to {
    width: 0;
    opacity: 0;
}

.slide-sidebar-enter-to,
.slide-sidebar-leave-from {
    width: 18rem;
    opacity: 1;
}
</style>
