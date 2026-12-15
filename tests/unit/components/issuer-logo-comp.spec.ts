// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import IssuerLogoComp from '~/components/global/IssuerLogoComp.vue';

const TIB = 'https://w3id.org/isil/DE-89';

describe('IssuerLogoComp', () => {
  test('shows the logo as a decorative round image at low resolution', () => {
    const wrapper = mount(IssuerLogoComp, { props: { issuerId: TIB } });

    expect(wrapper.attributes('aria-hidden')).toBe('true');
    expect(wrapper.classes()).toContain('rounded-full');
    expect(wrapper.get('img').attributes('src')).toBe('/iiif/21.11155%2FTIB/full/64,/0/default.webp');
    expect(wrapper.get('img').attributes('alt')).toBe('');
  });

  test('renders nothing for a data provider without PID', () => {
    expect(mount(IssuerLogoComp, { props: { issuerId: 'https://w3id.org/isil/DE-0000' } }).find('span').exists()).toBe(false);
    expect(mount(IssuerLogoComp).find('span').exists()).toBe(false);
  });

  test('disappears when the image cannot be loaded, without a placeholder', async () => {
    const wrapper = mount(IssuerLogoComp, { props: { issuerId: TIB } });

    await wrapper.get('img').trigger('error');

    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('span').exists()).toBe(false);
  });
});
