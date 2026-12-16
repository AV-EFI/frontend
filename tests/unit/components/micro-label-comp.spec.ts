// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import LabelComp from '~/components/micro/LabelComp.vue';

const global = { mocks: { $t: (key: string) => `t:${key}` } };

describe('LabelComp', () => {
  it('contains the label once, so copying the page does not repeat it', () => {
    const wrapper = mount(LabelComp, { props: { labelText: 'lastedit' }, global });
    expect(wrapper.text()).toBe('t:lastedit:');
  });

  it('keeps the colon away from screen readers', () => {
    const wrapper = mount(LabelComp, { props: { labelText: 'Regie', translateKey: false }, global });
    expect(wrapper.get('[aria-hidden="true"]').text()).toBe(':');
    expect(wrapper.text()).toBe('Regie:');
  });
});
