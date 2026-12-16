// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';
import CompilationViewCompAVefi from '~/components/views/CompilationViewCompAVefi.vue';

vi.stubGlobal('useHash', () => ({}));
vi.stubGlobal('useI18n', () => ({ locale: { value: 'de' } }));

const MANIFESTATION = '21.11155/90E63999-34B3-4A5F-B7A5-16C1C870BB18';
const ITEM = '21.11155/5AA2ACEE-4B6E-45DC-A02B-C4968EF77A78';

function mountView(resourceType: string, handle: string) {
  return mount(CompilationViewCompAVefi, {
    props: {
      resourceType,
      modelValue: {
        handle,
        compound_record: {
          _source: {
            handle: MANIFESTATION,
            has_record: { category: 'avefi:Manifestation', is_manifestation_of: [{ id: 'a' }, { id: 'b' }] },
            items: [{ handle: ITEM }],
            work_variants: [{ handle: 'a' }, { handle: 'b' }],
          },
        },
      },
    },
    global: {
      mocks: { $t: (key: string) => key },
      stubs: {
        ClientOnly: { template: '<slot />' },
        DetailManifestationListComp: {
          props: ['modelValue', 'openFirst'],
          template: '<div data-testid="manifestation" :data-open="openFirst !== undefined">{{ modelValue[0].handle }} {{ modelValue[0].items[0].handle }}</div>',
        },
        ViewsWorkViewCompParts: { template: '<div data-testid="parts" />' },
        DetailKeyValueComp: true,
      },
    },
  });
}

describe('CompilationViewCompAVefi', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  test('shows the manifestation with its items, expanded, between the notice and the works', () => {
    const wrapper = mountView('compilationManifestation', MANIFESTATION);
    const manifestation = wrapper.get('[data-testid="manifestation"]');

    expect(manifestation.text()).toBe(`${MANIFESTATION} ${ITEM}`);
    expect(manifestation.attributes('data-open')).toBe('true');
    const html = wrapper.html();
    expect(html.indexOf('class="alert"')).toBeLessThan(html.indexOf('data-testid="manifestation"'));
    expect(html.indexOf('data-testid="manifestation"')).toBeLessThan(html.indexOf('data-testid="parts"'));
  });

  test.each([
    ['compilationManifestation', MANIFESTATION],
    ['compilationItem', ITEM],
  ])('targets the resolved efi of a %s for highlighting', (resourceType, handle) => {
    mountView(resourceType, handle);

    expect(window.location.hash).toBe(`#${handle}`);
  });

  test('keeps an anchor that is already in the address', () => {
    window.history.replaceState(null, '', '/#elsewhere');
    mountView('compilationItem', ITEM);

    expect(window.location.hash).toBe('#elsewhere');
  });
});
