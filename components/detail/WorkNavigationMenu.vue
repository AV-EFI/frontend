<template>
    <ol class="menu work-section-menu w-full p-0">
        <li v-for="item in workItems" :key="item.id">
            <button
                type="button"
                class="work-section-menu-item"
                :class="{ 'work-section-menu-item--work': item.kind === 'work' }"
                @click="emit('select', item.id)"
            >
                <span class="work-section-menu-marker" aria-hidden="true">
                    <Icon :name="item.icon" class="h-4 w-4" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                    <span class="block truncate">{{ item.label }}</span>
                    <span v-if="item.description" class="block truncate text-xs text-base-content/60">
                        {{ item.description }}
                    </span>
                </span>
                <span v-if="typeof item.count === 'number'" class="badge badge-sm badge-outline">
                    {{ item.count }}
                </span>
            </button>
        </li>
        <li v-if="collectionItems.length" class="work-section-menu-separator" aria-hidden="true"></li>
        <li v-for="item in collectionItems" :key="item.id">
            <button
                type="button"
                class="work-section-menu-item"
                @click="emit('select', item.id)"
            >
                <span class="work-section-menu-marker" aria-hidden="true">
                    <Icon :name="item.icon" class="h-4 w-4" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                    <span class="block truncate">{{ item.label }}</span>
                    <span v-if="item.description" class="block truncate text-xs text-base-content/60">
                        {{ item.description }}
                    </span>
                </span>
                <span v-if="typeof item.count === 'number'" class="badge badge-sm badge-outline">
                    {{ item.count }}
                </span>
            </button>
        </li>
    </ol>
</template>

<script lang="ts">
export type WorkNavigationItem = {
    id: string;
    label: string;
    icon: string;
    count?: number;
    description?: string;
    kind: 'work' | 'collection';
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ items: WorkNavigationItem[] }>();
const emit = defineEmits<{ select: [id: string] }>();

const workItems = computed(() => props.items.filter(item => item.kind === 'work'));
const collectionItems = computed(() => props.items.filter(item => item.kind === 'collection'));
</script>

<style scoped>
.work-section-menu {
    position: relative;
    display: grid;
    gap: 0.25rem;
    padding-left: 0.25rem;
}

.work-section-menu::before {
    position: absolute;
    bottom: 0.625rem;
    left: 1.225rem;
    top: 0.625rem;
    width: 1px;
    background: color-mix(in oklab, var(--color-base-content) 18%, transparent);
    content: "";
}

.work-section-menu-separator {
    position: relative;
    z-index: 1;
    margin: 0.125rem 0 0.125rem 2.45rem;
    height: 1px;
    background: color-mix(in oklab, var(--color-base-content) 14%, transparent);
}

.work-section-menu-item {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 2.5rem;
    width: 100%;
    align-items: center;
    gap: 0.5rem;
    border-radius: 0.5rem;
    padding: 0.3rem 0.35rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    text-align: left;
    text-decoration: none;
    transition: background-color 120ms ease, color 120ms ease;
}

.work-section-menu-item:hover,
.work-section-menu-item:focus-visible {
    background: color-mix(in oklab, var(--color-primary) 10%, transparent);
}

.work-section-menu-item--work {
    margin-left: 0;
}

.work-section-menu-marker {
    display: grid;
    height: 1.75rem;
    width: 1.75rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--color-base-content) 18%, transparent);
    background: var(--color-base-100);
    color: color-mix(in oklab, var(--color-base-content) 70%, transparent);
}
</style>
