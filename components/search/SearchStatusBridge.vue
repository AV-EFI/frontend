<template>
    <span hidden />
</template>

<script setup lang="ts">
// Must be rendered inside <ais-instant-search>: only its descendants can inject the instance.
import { inject, onBeforeUnmount, onMounted } from 'vue';

type InstantSearchEvents = {
    status?: string;
    addListener?: (event: string, listener: () => void) => void;
    removeListener?: (event: string, listener: () => void) => void;
};

const emit = defineEmits<{ loading: [isLoading: boolean] }>();
const instance = inject<InstantSearchEvents | null>('$_ais_instantSearchInstance', null);

// 'stalled' is set only when a search takes longer than usual, so fast searches do not flash a placeholder.
// A follow-up request sets the status back to 'loading', which must not hide the placeholder again.
function sync() {
    if (instance?.status === 'loading') return;
    emit('loading', instance?.status === 'stalled');
}

onMounted(() => {
    instance?.addListener?.('render', sync);
    instance?.addListener?.('error', sync);
    sync();
});

onBeforeUnmount(() => {
    instance?.removeListener?.('render', sync);
    instance?.removeListener?.('error', sync);
});
</script>
