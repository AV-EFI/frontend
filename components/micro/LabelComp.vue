<template>
    <span
        class="tracking-wide text-xs font-bold dark:text-slate-300 text-neutral h-4"
        :class="fontSize"
    >
        {{ translateKey ? $t(labelText) : labelText }}<span aria-hidden="true">:</span>
    </span>
</template>

<script lang="ts" setup>
defineProps({
    labelText: {
        type: String,
        required: true
    },
    fontSize: {
        type: String,
        required: false,
        default: "text-xs"
    },
    translateKey: {
        type: Boolean,
        default: true
    }
});
</script>
