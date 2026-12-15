<template>
    <span v-if="src && !failed"
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-base-300 bg-white align-middle"
          aria-hidden="true">
        <img :src="src" alt="" class="h-full w-full object-contain p-[15%]" loading="lazy" decoding="async"
             @error="failed = true" />
    </span>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IIIF_LOGO_ICON_WIDTH } from '~/utils/iiif';
import { getIssuerLogoSrc } from '~/utils/issuerLogo';

// Decorative: the data provider's name is always written next to it. Without a logo nothing is shown.
const props = defineProps<{ issuerId?: string | null }>();

const failed = ref(false);
const src = computed(() => getIssuerLogoSrc(props.issuerId, IIIF_LOGO_ICON_WIDTH));
</script>

