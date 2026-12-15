<template>
    <div class="px-2 text-center">
        <div class="w-full flex flex-col justify-center max-lg:mt-6">
            <h2 class="text-3xl bree md:text-4xl font-extrabold mt-6 mb-4 lg:mb-6 text-center">
                {{ t('home.sections.issuers.title') }}
            </h2>
            <div class="flex" ref="issuerCarouselRef">
                <div v-if="issuerCarouselReady" class="w-full">
                    <ClientOnly>
                        <LazyGlobalIssuerCarouselComp />
                    </ClientOnly>
                </div>
                <div v-else class="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4" aria-hidden="true">
                    <article v-for="issuer in issuerPlaceholderItems" :key="issuer.name"
                             class="border border-base-200 rounded-2xl p-4 bg-white/90 dark:bg-base-200/70">
                        <figure class="flex items-center justify-center h-20 mb-3">
                            <img :src="issuer.image" :alt="issuer.alt" loading="lazy" decoding="async" width="220"
                                 height="80" class="max-h-full max-w-full object-contain" />
                        </figure>
                        <h3 class="text-base font-semibold">{{ issuer.name }}</h3>
                        <p class="text-sm opacity-75">{{ issuer.count.toLocaleString() }} {{ issuer.count === 1 ?
                            t('home.common.dataset') : t('home.common.datasets') }}</p>
                        <p class="text-xs opacity-70 mt-1">
                            {{ t('works') }}: {{ issuer.works.toLocaleString() }} · {{ t('manifestations') }}: {{ issuer.manifestations.toLocaleString() }} · {{ t('items') }}: {{ issuer.items.toLocaleString() }}
                        </p>
                    </article>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useIntersectionObserver } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import topIssuersData from '~/data/top-issuers.json';
import issuerImagesData from '~/data/issuer-images.json';
import { getIssuerLogoSrc } from '~/utils/issuerLogo';

const { t } = useI18n();

const issuerCarouselRef = ref<HTMLElement | null>(null);
const issuerCarouselReady = ref(false);

interface TopIssuer {
    name: string;
    id: string | null;
    doc_count: number;
    category_counts?: Record<string, number>;
}
interface IssuerImageInfo {
    name?: string;
    image?: string;
    alt?: string;
}

const issuerPlaceholderItems = computed(() => {
    const issuersData = topIssuersData as { issuers?: TopIssuer[] };
    const imagesData = issuerImagesData as { mappings?: Record<string, IssuerImageInfo>; fallback?: IssuerImageInfo };
    const issuers = Array.isArray(issuersData?.issuers) ? issuersData.issuers : [];
    const mappings = imagesData?.mappings || {};
    const fallback = imagesData?.fallback || {};

    return issuers.slice(0, 4).map((issuer) => {
        const imageInfo = issuer.id && mappings[issuer.id] ? mappings[issuer.id] : null;
        return {
            name: issuer.name,
            count: issuer.doc_count,
            works: issuer.category_counts?.['avefi:WorkVariant'] ?? 0,
            manifestations: issuer.category_counts?.['avefi:Manifestation'] ?? issuer.doc_count ?? 0,
            items: issuer.category_counts?.['avefi:Item'] ?? 0,
            image: getIssuerLogoSrc(issuer.id, 'max') || imageInfo?.image || fallback.image,
            alt: imageInfo?.alt || `${issuer.name} ${t('press.assetTypes.logo')}`
        };
    });
});

if (import.meta.client) {
    const { stop } = useIntersectionObserver(
        issuerCarouselRef,
        ([entry]) => {
            if (entry?.isIntersecting) {
                issuerCarouselReady.value = true;
                stop();
            }
        },
        { rootMargin: '240px 0px' }
    );
}
</script>
