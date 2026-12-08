// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import FilmRelatedMaterialsComp from '~/components/detail/FilmRelatedMaterialsComp.vue';
import type { DisplayFilmRelatedMaterial } from '~/composables/useFilmRelatedMaterials';

const { messages, translate } = vi.hoisted(() => {
  const messages: Record<string, string> = {};
  return { messages, translate: (key: string) => messages[key] ?? key };
});

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: translate,
  }),
}));

const PROXIED_IMAGE_HOST = 'images.example.org';

vi.stubGlobal('useImage', () => Object.assign(
  (source: string, _modifiers: object, { preset }: { preset: string }) =>
    `/_ipx/${preset}/${encodeURIComponent(source)}`,
  { options: { domains: [PROXIED_IMAGE_HOST] } },
));

const ISIL = 'https://w3id.org/isil/DE-MUS-407010';

const poster: DisplayFilmRelatedMaterial = {
  handle: '21.11155/FBM-1',
  type: 'Posters',
  has_record_type: 'SingleObject',
  has_access_status: 'Viewing',
  described_by: { has_issuer_id: ISIL, has_issuer_name: 'Museum - Berlin' },
  has_identifier: [
    { category: 'avefi:AVefiResource', id: '21.11155/FBM-1' },
    { category: 'avefi:LocalResource', id: 'INV-4711' },
  ],
  has_primary_title: { has_name: 'Poster A' },
  is_part_of: [{ has_primary_title: { has_name: 'Poster set' } }],
  is_part_of_collection: { has_name: 'Collection A' },
  has_object_type: [{ has_name: 'Free text object type' }],
  has_physical_characteristics: [
    {
      has_name: 'Sheet',
      has_material: [{ has_name: 'Paper' }],
      has_extent: [{ has_dimension: 'Height', has_value: '84', has_unit: 'Centimetre' }],
    },
    {
      has_name: 'Frame',
      has_material: [{ has_name: 'Wood' }],
      has_technique: [{ has_name: 'carved' }],
    },
  ],
  has_mediaresource: {
    has_webresource: 'https://images.example.org/poster-a',
    has_alternative_text: 'Alternative text A',
  },
  has_webresource: ['https://provider.example.org/record/1'],
};

const script: DisplayFilmRelatedMaterial = {
  handle: '21.11155/FBM-2',
  type: 'Scripts',
  has_record_type: 'ObjectGroup',
  described_by: { has_issuer_id: ISIL, has_issuer_name: 'Museum – Berlin' },
  has_primary_title: { has_name: 'Script B' },
};

const mountComponent = (materials: DisplayFilmRelatedMaterial[] = [poster, script]) =>
  mount(FilmRelatedMaterialsComp, {
    props: {
      materials,
    },
    global: {
      stubs: {
        Icon: { template: '<i />' },
      },
      mocks: {
        $t: translate,
      },
    },
  });

describe('FilmRelatedMaterialsComp', () => {
  test('shows the fields of the extended schema', () => {
    const item = mountComponent([poster]).get('[role="listitem"]');

    for (const expected of [
      'Viewing',
      'Free text object type',
      'Collection A',
      'Paper, Wood',
      'carved',
      'Height: 84, Centimetre',
      'Poster set',
    ]) {
      expect(item.text()).toContain(expected);
    }
  });

  test('labels the facts with schema attribute names', () => {
    const labels = mountComponent([{
      ...poster,
      described_by: { ...poster.described_by, has_source_key: ['154956'] },
      has_note: ['Note A'],
    }]).get('[role="listitem"]').findAll('dt').map((term) => term.text());

    expect(labels).toEqual(expect.arrayContaining([
      'has_issuer_id',
      'has_source_key',
      'has_material',
      'has_technique',
      'has_extent',
      'has_note',
    ]));
  });

  test('translates schema values that have a message and keeps the others as delivered', () => {
    Object.assign(messages, { PreferredTitle: 'Preferred title message', Centimetre: 'Unit message' });
    const item = mountComponent([{
      ...poster,
      has_primary_title: { has_name: 'Poster A', type: 'PreferredTitle' },
    }]).get('[role="listitem"]');

    expect(item.text()).toContain('(Preferred title message)');
    expect(item.text()).toContain('Height: 84, Unit message');
    expect(item.text()).toContain('Posters');

    for (const key of Object.keys(messages)) delete messages[key];
  });

  test('explains why untranslated values are shown as delivered', () => {
    expect(mountComponent().get('[data-testid="translation-notice"]').text())
      .toBe('filmRelatedMaterialsTranslationNotice');
  });

  test('marks the section and every card with the film-related materials colour', () => {
    const wrapper = mountComponent();

    expect(wrapper.get('header .badge-film-related-materials').text()).toBe('2');
    const items = wrapper.findAll('[role="listitem"]');
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.classes()).toEqual(expect.arrayContaining(['level-stripe', 'level-stripe--film-related-materials']));
    }
  });

  test('stores but does not display the inventory number', async () => {
    const wrapper = mountComponent();

    expect(wrapper.html()).not.toContain('INV-4711');

    // Whether it stays searchable is undecided, so the previous behaviour is kept.
    await wrapper.get('input[type="search"]').setValue('INV-4711');
    await flushPromises();

    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(1);
    expect(wrapper.get('[role="listitem"]').text()).not.toContain('INV-4711');
  });

  test('filters film-related materials by search text', async () => {
    const wrapper = mountComponent();

    await wrapper.get('input[type="search"]').setValue('Script B');
    await flushPromises();

    const materials = wrapper.findAll('[role="listitem"]');
    expect(materials).toHaveLength(1);
    expect(materials[0]?.text()).toContain('Script B');
  });

  test('offers each holding institution once, even with differing spellings', async () => {
    const wrapper = mountComponent();
    const issuerSelect = wrapper.findAll('select')[2]!;

    expect(issuerSelect.findAll('option').map((option) => option.attributes('value'))).toEqual(['', ISIL]);

    await issuerSelect.setValue(ISIL);
    await flushPromises();

    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(2);
  });

  test('links the data provider landing page and shows the media file through the image proxy', () => {
    const items = mountComponent().findAll('[role="listitem"]');

    expect(items[0]?.get('a').attributes('href')).toBe('https://provider.example.org/record/1');
    expect(items[0]?.get('img').attributes('src'))
      .toBe(`/_ipx/materialPreview/${encodeURIComponent('https://images.example.org/poster-a')}`);
    expect(items[0]?.get('img').attributes('alt')).toBe('Alternative text A');
    expect(items[1]?.find('a').exists()).toBe(false);
    expect(items[1]?.find('img').exists()).toBe(false);
    expect(items[1]?.find('.material-thumbnail__placeholder').exists()).toBe(true);
  });

  test('shows the placeholder when the media file fails to load', async () => {
    const item = mountComponent([poster]).get('[role="listitem"]');

    await item.get('img').trigger('error');

    expect(item.find('img').exists()).toBe(false);
    expect(item.find('.material-thumbnail__placeholder').exists()).toBe(true);
  });

  test('shows the placeholder instead of loading images from hosts the proxy does not accept', () => {
    const item = mountComponent([{
      ...poster,
      has_mediaresource: { has_webresource: 'https://unlisted.example.org/poster-a' },
    }]).get('[role="listitem"]');

    expect(item.find('img').exists()).toBe(false);
    expect(item.find('.material-thumbnail__placeholder').exists()).toBe(true);
  });

  test('does not use unsafe URLs from record data', () => {
    const item = mountComponent([{
      ...poster,
      has_webresource: ['javascript:alert(1)'],
      has_mediaresource: { has_webresource: 'javascript:alert(1)' },
    }]).get('[role="listitem"]');

    expect(item.find('a').exists()).toBe(false);
    expect(item.find('img').exists()).toBe(false);
  });
});
