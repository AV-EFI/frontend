import { describe, expect, test, vi } from 'vitest';
import { IIIF_THUMBNAIL_WIDTH, iiifImageUrl } from '../../../utils/iiif';
import {
  buildIiifInfo,
  listIiifSizes,
  parseIiifPath,
  resolveIiifWidth,
} from '../../../server/utils/iiif/request';
import issuerImages from '../../../data/issuer-images.json';
import topIssuers from '../../../data/top-issuers.json';
import { parseAllowedSource, resolveIiifSource } from '../../../server/utils/iiif/source';

vi.mock('../../../server/utils/filmRelatedMaterials', () => ({
  getMaterialImageSource: async () => undefined,
}));

const HANDLE = '21.11155/8F5FD359-2C12-5213-8F55-4BB09755EC3B';

describe('IIIF image URLs', () => {
  test('the URL the frontend builds is the URL the service accepts', () => {
    const url = iiifImageUrl(HANDLE, IIIF_THUMBNAIL_WIDTH);

    expect(url).toBe('/iiif/21.11155%2F8F5FD359-2C12-5213-8F55-4BB09755EC3B/full/384,/0/default.webp');
    expect(parseIiifPath(url)).toEqual({ kind: 'image', identifier: HANDLE, width: 384, format: 'webp' });
  });

  test('builds the URL for the largest size', () => {
    expect(iiifImageUrl('21.11155/HDF', 'max')).toBe('/iiif/21.11155%2FHDF/full/max/0/default.webp');
  });

  test('reads the info document and the largest size', () => {
    expect(parseIiifPath('/iiif/logo%3ADE-2282/info.json')).toEqual({ kind: 'info', identifier: 'logo:DE-2282' });
    expect(parseIiifPath('/iiif/abc/full/max/0/default.jpg'))
      .toEqual({ kind: 'image', identifier: 'abc', width: 'max', format: 'jpg' });
  });

  test.each([
    '/iiif/abc',
    '/iiif/abc/full/384,/90/default.webp',
    '/iiif/abc/full/384,/0/gray.webp',
    '/iiif/abc/full/384,/0/default.gif',
    '/iiif/abc/0,0,100,100/384,/0/default.webp',
    '/iiif/abc/full/!384,384/0/default.webp',
    '/iiif/abc/full/pct:50/0/default.webp',
    '/iiif/abc/full/384,/!0/default.webp',
    '/iiif/%E0%A4%A/info.json',
    '/other/abc/info.json',
  ])('refuses %s: no region, rotation, quality change or other size form', (path) => {
    expect(parseIiifPath(path)).toBeUndefined();
  });
});

describe('IIIF sizes', () => {
  test('offers the allowed widths that do not enlarge the source, keeping the aspect ratio', () => {
    expect(listIiifSizes(1200, 800)).toEqual([
      { width: 64, height: 43 },
      { width: 192, height: 128 },
      { width: 384, height: 256 },
      { width: 768, height: 512 },
    ]);
    expect(listIiifSizes(300, 150)).toEqual([
      { width: 64, height: 32 },
      { width: 192, height: 96 },
      { width: 300, height: 150 },
    ]);
  });

  test('keeps a small original available at its own width', () => {
    expect(listIiifSizes(97, 108)).toEqual([{ width: 64, height: 71 }, { width: 97, height: 108 }]);
    expect(listIiifSizes(50, 80)).toEqual([{ width: 50, height: 80 }]);
    expect(resolveIiifWidth('max', listIiifSizes(97, 108))).toBe(97);
  });

  test('refuses widths that are not offered and resolves max to the largest', () => {
    const sizes = listIiifSizes(1200, 800);

    expect(resolveIiifWidth(384, sizes)).toBe(384);
    expect(resolveIiifWidth(4000, sizes)).toBeUndefined();
    expect(resolveIiifWidth(385, sizes)).toBeUndefined();
    expect(resolveIiifWidth('max', sizes)).toBe(768);
  });

  test('describes the service in the info document', () => {
    const info = buildIiifInfo('https://av-efi.net/iiif/abc', { width: 1200, height: 800 });

    expect(info).toMatchObject({
      id: 'https://av-efi.net/iiif/abc',
      type: 'ImageService3',
      profile: 'level1',
      width: 1200,
      height: 800,
      extraFormats: ['webp'],
    });
    expect(info.sizes).toHaveLength(4);
  });
});

describe('allowed image sources', () => {
  const hosts = ['picsum.photos', 'fastly.picsum.photos'];

  test('accepts https URLs on the configured hosts', () => {
    expect(parseAllowedSource('https://picsum.photos/seed/a/1200/800', hosts)?.host).toBe('picsum.photos');
  });

  test.each([
    'http://picsum.photos/seed/a/1200/800',
    'https://evil.example.org/a.jpg',
    'https://picsum.photos.evil.example.org/a.jpg',
    'https://user@evil.example.org@picsum.photos/a.jpg',
    'file:///etc/passwd',
    'not a url',
  ])('refuses %s', (value) => {
    expect(parseAllowedSource(value, hosts)).toBeUndefined();
  });
});

describe('institution logos', () => {
  const pids = Object.values(issuerImages.mappings).map(({ pid }) => pid);

  test('the generated issuer list carries the same PIDs as the logo mapping', () => {
    const pidByIssuerId = (issuers: Array<{ id: string | null; pid?: string | null }>) =>
      Object.fromEntries(issuers.map(({ id, pid }) => [id, pid]));

    expect(pidByIssuerId(topIssuers.issuers)).toEqual(
      Object.fromEntries(Object.entries(issuerImages.mappings).map(([id, { pid }]) => [id, pid])),
    );
    expect(pids.every((pid) => /^21\.11155\/[A-Z]+$/.test(pid))).toBe(true);
  });

  test.each(pids)('serves the logo of the data provider %s', async (pid) => {
    await expect(resolveIiifSource(pid, [])).resolves.toMatchObject({ kind: 'logo' });
  });

  test('knows no logo for an unknown institution', async () => {
    await expect(resolveIiifSource('21.11155/XXX', [])).resolves.toBeUndefined();
  });
});
