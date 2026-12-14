import { describe, expect, test } from 'vitest';
import type { H3Event } from 'h3';
import guard from '../../../server/middleware/image-proxy-guard';
import ipxProvider from '../../../node_modules/@nuxt/image/dist/runtime/providers/ipx.js';
import { MATERIAL_PREVIEW } from '../../../utils/imagePresets';

const request = (path: string) => () => guard({ path } as H3Event);
const SOURCE = 'https://picsum.photos/600';

describe('image proxy guard', () => {
  test.each([
    `/_ipx/f_webp&fit_cover&s_192x192/${SOURCE}`,
    `/_ipx/fit_cover&f_webp&s_192x192/${SOURCE}`,
    '/search?query=x',
  ])('lets %s pass', (path) => {
    expect(request(path)).not.toThrow();
  });

  test.each([
    `/_ipx/f_webp&fit_cover&s_4000x4000/${SOURCE}`,
    `/_ipx/w_4000/${SOURCE}`,
    `/_ipx/_/${SOURCE}`,
    `/_ipx/f_webp&fit_cover&s_192x192&s_4000x4000/${SOURCE}`,
    `/_ipx/f_webp,fit_cover,s_192x192,enlarge/${SOURCE}`,
  ])('rejects %s', (path) => {
    expect(request(path)).toThrow('Image size not allowed');
  });

  test('accepts the URL the image provider builds for the preview preset', () => {
    const provider = ipxProvider();
    const context = { options: { nuxt: { baseURL: '/' } } } as Parameters<typeof provider.getImage>[2];
    const { url } = provider.getImage(SOURCE, { modifiers: { ...MATERIAL_PREVIEW } }, context) as { url: string };

    expect(url).toContain('s_192x192');
    expect(request(url)).not.toThrow();
  });
});
