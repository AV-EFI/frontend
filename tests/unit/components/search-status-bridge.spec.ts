// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import SearchStatusBridge from '~/components/search/SearchStatusBridge.vue';

describe('SearchStatusBridge', () => {
  test('reports loading from a stalled search until it is idle and stops listening on unmount', () => {
    const listeners = new Map<string, () => void>();
    const instance = {
      status: 'idle',
      addListener: (event: string, listener: () => void) => listeners.set(event, listener),
      removeListener: (event: string) => listeners.delete(event),
    };
    const wrapper = mount(SearchStatusBridge, { global: { provide: { '$_ais_instantSearchInstance': instance } } });

    for (const status of ['loading', 'stalled', 'loading', 'idle']) {
      instance.status = status;
      listeners.get('render')!();
    }

    expect(wrapper.emitted('loading')).toEqual([[false], [true], [false]]);
    wrapper.unmount();
    expect(listeners.size).toBe(0);
  });
});
