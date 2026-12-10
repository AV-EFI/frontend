<template>
    <div>
        <div v-if="mir" class="level-stripe level-stripe--work px-2" role="region" :aria-label="`${$t('detailsFor')} ${
            mir?.has_primary_title?.has_name ?? ''
        }`">
        </div>
        <div v-else>
            <pre>{{ mir }}</pre>
        </div>
        <div v-if="(mir?.is_manifestation_of?.length ?? 0) > 0 && (dataObject?.compound_record?._source?.work_variants?.length ?? 0) > 0"
             class="mt-4">
            <div class="alert">
                <p v-if="resourceType == 'compilationManifestation'" v-html="$t('multihelptextManifestation', {'name': escapeHtml(dataObject?.handle ?? '')})"></p>
                <p v-else-if="resourceType == 'compilationItem'" v-html="$t('multihelptextItem', {'name': escapeHtml(dataObject?.handle ?? ''), 'manifestation': escapeHtml(dataObject.compound_record?._source?.handle ?? '')})"></p>
                <p v-else v-html="$t('multihelptext', {'name': escapeHtml(dataObject?.handle ?? '')})"></p>
            </div>
            <ClientOnly v-if="manifestationList.length">
                <DetailManifestationListComp v-model="manifestationList" open-first class="mb-4" />
            </ClientOnly>
            <ViewsWorkViewCompParts :type="resourceType"
                                    :parts="dataObject?.compound_record?._source?.work_variants ?? []"
                                    :handle="dataObject?.handle ?? dataObject?.compound_record?._source?.handle" />
        </div>

        <!-- 12 Letzte Bearbeitung -->
        <div v-if="dataObject?.compound_record?._source?.['@timestamp']" class="w-full mt-4 justify-center items-center">
            <DetailKeyValueComp class="col-span-full mx-auto" keytxt="lastedit" :clip="false"
                                :valtxt="formatTimestamp(dataObject.compound_record._source['@timestamp'])" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { escapeHtml } from '~/utils/safeHtml';
import type { WorkVariant, Manifestation } from "~/models/interfaces/schema/avefi_schema_type_utils";
import type { MovingImageRecord } from "~/models/interfaces/schema/avefi_schema.js";
import type { IAVefiItem } from "~/models/interfaces/generated/IAVefiItem";
import type { Part } from "./WorkViewCompParts.vue";

// Enable hash navigation for manifestations and items
useHash();

defineProps<{
    resourceType: string;
}>();

interface DataObject {
    handle?: string;
    compound_record?: {
        _source?: {
            handle?: string;
            '@timestamp'?: number;
            has_record?: WorkVariant | Manifestation;
            items?: IAVefiItem[];
            work_variants?: Part[];
        };
    };
}

const dataJson = defineModel({ type: Object, required: true });
// Defensive parse
let dataObject: DataObject = {};
try {
    dataObject = (dataJson.value ?? {}) as DataObject;
} catch {
    dataObject = {};
}

// has_record here is either a WorkVariant or (for compilationManifestation/compilationItem
// resource types) a Manifestation, hence the union rather than reusing WorkViewCompAVefi's mir typing.
const mir = (dataObject?.compound_record?._source?.has_record ?? null) as (WorkVariant & Partial<Manifestation>) | null;

// The manifestation this page is about, with its items, in the shape the work page's list expects.
const source = dataObject?.compound_record?._source;
const manifestationList = ref(
    source?.handle && source.has_record?.category === 'avefi:Manifestation'
        ? [{ handle: source.handle, has_record: source.has_record as unknown as MovingImageRecord, items: source.items ?? [] }]
        : []
);

// A resolved manifestation or item efi is highlighted and scrolled to by useHash.
onMounted(() => {
    const requested = dataObject.handle;
    const isShown = manifestationList.value.some((manifestation) =>
        manifestation.handle === requested || manifestation.items.some((item) => item.handle === requested));
    if (!isShown || window.location.hash) return;

    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#${requested}`);
    window.dispatchEvent(new Event('hashchange'));
});

// helpers
function formatTimestamp(ts: string | number): string {
    try {
        const d = new Date(ts);
        return isNaN(d.getTime()) ? "" : d.toLocaleString("de-DE", { timeZone: "Europe/Berlin" });
    } catch {
        return "";
    }
}
</script>

<style scoped>
.collapse-plus>.collapse-title:after {
    top: 25%;
}
</style>
