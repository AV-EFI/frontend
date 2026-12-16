<script setup lang="ts">
definePageMeta({
    auth: false,
});

const route = useRoute();
const { t } = useI18n();
const siteUrl = useSiteUrl();

const items: string[] = [
    String(route.query.prev ?? ''),
    String(route.query.next ?? ''),
];

const hasValidParams = computed(() => {
    return Boolean(items[0] && items[1] && items[0] !== items[1]);
});

const errorMessage = computed(() => {
    if (!items[0] && !items[1]) {
        return t('missingBothDatasets');
    } else if (!items[0]) {
        return t('missingDataset1');
    } else if (!items[1]) {
        return t('missingDataset2');
    } else if (items[0] === items[1]) {
        return t('duplicateComparisonDatasets');
    }
    return null;
});

// Fetch dataset titles
type CompareDataset = {
    compound_record?: {
        _source?: {
            has_record?: {
                has_primary_title?: {
                    has_name?: string;
                };
            };
        };
    };
    _source?: {
        has_record?: {
            has_primary_title?: {
                has_name?: string;
            };
        };
    };
};

const prevData = ref<CompareDataset | null>(null);
const nextData = ref<CompareDataset | null>(null);

if (hasValidParams.value) {
    try {
        const [prev, next] = await Promise.all([
            getDataSet(items[0] ?? ''),
            getDataSet(items[1] ?? '')
        ]);
        prevData.value = prev;
        nextData.value = next;
    } catch (error) {
        console.error('Error fetching dataset titles for SEO:', error);
    }
}

const getPrimaryTitle = (data: CompareDataset | null): string | null => {
    if (!data) return null;
    const source = data?.compound_record?._source || data?._source;
    return source?.has_record?.has_primary_title?.has_name || null;
};

// SEO metadata
const pageTitle = computed(() => {
    if (hasValidParams.value) {
        const prevTitle = getPrimaryTitle(prevData.value) || (items[0] ?? '').split('/').pop();
        const nextTitle = getPrimaryTitle(nextData.value) || (items[1] ?? '').split('/').pop();
        return t('seo.compare.titleWithItems', { prev: prevTitle, next: nextTitle });
    }
    return t('seo.compare.title');
});

const pageDescription = computed(() => {
    return hasValidParams.value ? t('seo.compare.descriptionWithItems') : t('seo.compare.description');
});

const canonical = computed(() => {
    const baseUrl = siteUrl.value || 'https://www.av-efi.net';
    if (hasValidParams.value) {
        return `${baseUrl}/compare?prev=${items[0]}&next=${items[1]}`;
    }
    return `${baseUrl}/compare`;
});

function currentComparisonUrl(): string {
    if (typeof window !== 'undefined') {
        return window.location.href;
    }

    const baseUrl = siteUrl.value || 'https://www.av-efi.net';
    return `${baseUrl}${route.fullPath || `/compare?prev=${items[0]}&next=${items[1]}`}`;
}

function reportComparisonToAVefi() {
    if (typeof window === 'undefined') return;

    const initialMessage = t('share.compareReportTemplate', {
        url: currentComparisonUrl(),
    }) as string;

    window.dispatchEvent(
        new CustomEvent('open-contact-drawer', {
            detail: { initialMessage },
        })
    );
}

(useSeoMeta as (meta: Record<string, unknown>) => void)({
    title: pageTitle,
    description: pageDescription,
    ogTitle: pageTitle,
    ogDescription: pageDescription,
    ogType: 'website',
    ogUrl: canonical,
    twitterCard: 'summary',
    twitterTitle: pageTitle,
    twitterDescription: pageDescription,
    keywords: [
        'Vergleichsansicht',
        'Datensatzvergleich',
        'Filmvergleich',
        'Metadatenvergleich',
        'Versionen eines Films',
        'Manifestationsvergleich',
        'Exemplarvergleich',
        'Parallelansicht',
        'Filmmetadaten',
        'Archivdaten',
        'Persistent Identifier',
        'Handle PID',
    ].join(', '),
});

useSchemaOrg([
    defineWebPage({
        '@id': canonical,
        name: pageTitle,
        description: pageDescription,
        url: canonical
    })
]);

</script>
<template>
    <div class="scroll-auto">
        <GlobalBreadcrumbsComp :breadcrumbs="[
            [$t('home.breadcrumbs'), '/'],
            [$t('comparison'), ''],
        ]" />
        <div class="container mt-4 snap-y snap-mandatory md:px-4 mx-auto">
            <GlobalPageTitleComp variant="panel" class="mb-4 dark:text-white">
                {{ $t('comparison') }}
            </GlobalPageTitleComp>

            <div v-if="!hasValidParams" class="alert alert-error mb-4 w-full max-w-96">
                <Icon name="tabler:alert-circle" class="w-6 h-6" />
                <div>
                    <h3 class="font-bold">{{ $t('invalidComparisonUrl') }}</h3>
                    <div class="text-sm">{{ errorMessage }}</div>
                    <div class="text-xs mt-2">{{ $t('comparisonUrlHelp') }}</div>
                </div>
            </div>

            <div v-else class="space-y-3">
                <div class="flex justify-end">
                    <button
                        type="button"
                        class="btn btn-outline btn-sm gap-2"
                        :aria-label="$t('reportComparisonToAVefi')"
                        @click="reportComparisonToAVefi"
                    >
                        <Icon name="tabler:message-report" class="h-4 w-4" aria-hidden="true" />
                        <span>{{ $t('reportComparisonToAVefi') }}</span>
                    </button>
                </div>

                <div role="tablist" class="tabs tabs-bordered">
                    <input type="radio" name="compare_tabs" role="tab" class="tab min-w-48" :aria-label="$t('compareRegular')"
                           checked="true">
                    <div role="tabpanel"
                         class="tab-content bg-base-100 border-base-300 rounded-box p-2 md:p-6 snap-always snap-start">
                        <ClientOnly fallback-tag="span" :fallback="$t('loadingDatasets')">
                            <LazyGlobalCompareViewProps :items="items" />
                        </ClientOnly>
                    </div>
                    <input type="radio" name="compare_tabs" role="tab" class="tab min-w-48 hidden" :aria-label="$t('compareRaw')">
                    <div role="tabpanel" class="tab-content bg-base-100 border-base-300 p-6 snap-always snap-start">
                        <div>
                            <ClientOnly fallback-tag="span" :fallback="$t('loadingDatasets')">
                                <LazyGlobalCompareViewRaw :items="items" />
                            </ClientOnly>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
