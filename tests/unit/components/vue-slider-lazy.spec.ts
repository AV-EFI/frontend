// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { nextTick, onBeforeUnmount, onMounted, reactive } from 'vue';
import { describe, expect, test, vi } from 'vitest';

vi.stubGlobal('onMounted', onMounted);
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount);

const route = vi.hoisted(() => ({ current: { query: {} as Record<string, string>, path: '/search' } }));

vi.mock('vue-router', () => ({
  useRoute: () => route.current,
  useRouter: () => ({ replace: vi.fn() }),
}));

route.current = reactive(route.current);
const { default: VueSlider } = await import('~/components/input/VueSlider.vue');

const sliderStub = { name: 'Slider', template: '<div data-testid="slider" />' };

function mountSlider() {
  return mount(VueSlider, {
    global: {
      stubs: {
        Slider: sliderStub,
        IntegerField: { template: '<input />' },
        Icon: { template: '<span />' },
        MicroBadgeCategoryComp: { template: '<span />' },
        AisConfigure: { template: '<div />' },
        'ais-configure': { template: '<div />' },
      },
      mocks: { $t: (key: string) => key },
    },
  });
}

describe('VueSlider', () => {
  test('builds the slider only once the panel is opened, and keeps it after closing', async () => {
    const wrapper = mountSlider();
    const panelToggle = wrapper.get('input.collapse-checkbox');

    expect(wrapper.findComponent(sliderStub).exists()).toBe(false);

    await panelToggle.setValue(true);
    await nextTick();
    expect(wrapper.findComponent(sliderStub).exists()).toBe(true);

    await panelToggle.setValue(false);
    await nextTick();
    expect(wrapper.findComponent(sliderStub).exists()).toBe(true);
  });

  test('keeps the search parameters unchanged when other filters change the URL', async () => {
    const wrapper = mountSlider();
    const parameters = () => (wrapper.vm as unknown as { configureNumericRefinements: object }).configureNumericRefinements;
    const before = parameters();

    route.current.query = { query: 'Berlin' };
    await nextTick();
    expect(parameters()).toBe(before);

    route.current.query = { 'numericRefinement[production_in_year][>=]': '1950' };
    await nextTick();
    expect(parameters()).toHaveProperty('production_in_year');
  });
});
