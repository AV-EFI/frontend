// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import ManifestationHeaderComp from '~/components/detail/ManifestationHeaderComp.vue';
import IssuerLogoComp from '~/components/global/IssuerLogoComp.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const HANDLE = '21.11155/AF1BEFE7-6E44-41DF-8727-5EAF19503FF9';

function mountHeader(issuerId?: string, type?: string) {
  return mount(ManifestationHeaderComp, {
    props: {
      type,
      manifestation: {
        handle: HANDLE,
        has_record: {
          category: 'avefi:Manifestation',
          has_primary_title: { has_name: 'Metropolis' },
          described_by: { has_issuer_name: 'Deutsche Kinemathek', has_issuer_id: issuerId },
        },
        items: [],
      },
      headingId: 'manifestation-heading-0',
    },
    global: {
      mocks: { $t: (key: string) => key },
      components: { GlobalIssuerLogoComp: IssuerLogoComp },
      stubs: {
        Icon: true,
        SearchGenericIconList: true,
        MicroBadgeCategoryComp: { props: ['category'], template: '<span data-testid="badge">{{ category }}</span>' },
        MicroEfiCopyComp: true,
      },
    },
  });
}

describe('ManifestationHeaderComp collapsed row', () => {
  test('shows the efi once, next to the category badge', () => {
    const visibleText = mountHeader().find('div.flex-col').text();

    expect(visibleText.split(HANDLE)).toHaveLength(2);
  });

  test('keeps the category badge, the title and the issuer', () => {
    const wrapper = mountHeader();

    expect(wrapper.get('[data-testid="badge"]').text()).toBe('avefi:Manifestation');
    expect(wrapper.text()).toContain('Metropolis');
    expect(wrapper.text()).toContain('Deutsche Kinemathek');
  });

  test.each(['searchresult', undefined])('shows the data provider logo before the name (%s)', (type) => {
    const wrapper = mountHeader('https://w3id.org/isil/DE-MUS-407010', type);

    expect(wrapper.get('img').attributes('src')).toBe('/iiif/21.11155%2FSDK/full/64,/0/default.webp');
    expect(wrapper.get('img').attributes('alt')).toBe('');
    expect(wrapper.text()).toContain('Deutsche Kinemathek');
  });

  test('shows no logo for a data provider without PID, and no placeholder', () => {
    expect(mountHeader('https://w3id.org/isil/DE-0000').find('img').exists()).toBe(false);
    expect(mountHeader().find('img').exists()).toBe(false);
  });
});
