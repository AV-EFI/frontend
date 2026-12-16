import { nextTick, onMounted, onUnmounted, ref, watch, type WatchSource } from 'vue';

const HEADER_SELECTOR = 'header.fixed.top-0';

/**
 * Tracks when the work-level details have scrolled behind the header, so that the summary bar can
 * replace them. While the details are collapsed on mobile, their toggle marks the end of the work level.
 */
export function useProductionSummaryBar(layoutChanges: WatchSource[]) {
  const productionInfoOutOfSight = ref(false);
  const navbarSummaryTop = ref('var(--header-height)');
  let intersectionObserver: IntersectionObserver | null = null;
  let headerObserver: ResizeObserver | null = null;

  const header = () => document.querySelector<HTMLElement>(HEADER_SELECTOR);
  const isShown = (element: HTMLElement | null): element is HTMLElement =>
    Boolean(element && element.getClientRects().length > 0);

  function observeProductionInfo() {
    if (!import.meta.client || !('IntersectionObserver' in window)) return;

    intersectionObserver?.disconnect();
    intersectionObserver = null;

    const events = document.getElementById('work-events');
    const target = isShown(events) ? events : document.getElementById('work-details-toggle');
    if (!isShown(target)) {
      productionInfoOutOfSight.value = false;
      return;
    }

    const headerBottom = Math.max(Math.round(header()?.getBoundingClientRect().bottom ?? 0), 0);

    intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        productionInfoOutOfSight.value = !entry.isIntersecting
          && entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? headerBottom);
      },
      { root: null, rootMargin: `-${headerBottom}px 0px 0px 0px`, threshold: 0 },
    );
    intersectionObserver.observe(target);
  }

  function update() {
    if (!import.meta.client) return;

    const headerBottom = header()?.getBoundingClientRect().bottom;
    navbarSummaryTop.value = typeof headerBottom === 'number' && headerBottom > 0
      ? `${Math.round(headerBottom)}px`
      : 'var(--header-height)';
    observeProductionInfo();
  }

  watch(layoutChanges, () => nextTick(observeProductionInfo));

  onMounted(() => {
    update();
    const element = header();
    if (element && 'ResizeObserver' in window) {
      headerObserver = new ResizeObserver(update);
      headerObserver.observe(element);
    }
    window.addEventListener('resize', update);
  });

  onUnmounted(() => {
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    headerObserver?.disconnect();
    headerObserver = null;
    window.removeEventListener('resize', update);
  });

  return { productionInfoOutOfSight, navbarSummaryTop };
}
