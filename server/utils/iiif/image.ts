import sharp from 'sharp';
import type { IiifFormat } from '../../../utils/iiif';
import type { IiifSize } from './request';
import { parseAllowedSource, type IiifSource } from './source';

const SOURCE_FETCH_TIMEOUT_MS = 10_000;
const SOURCE_MAX_REDIRECTS = 3;
const SOURCE_MAX_BYTES = 25 * 1024 * 1024;
const SOURCE_CACHE_MAX_ENTRIES = 32;
const WEBP_QUALITY = 80;
const JPEG_QUALITY = 82;

export class IiifSourceError extends Error {}

/** Recently used originals, so the info document and the sizes of one image fetch it only once. */
const recentSources = new Map<string, Promise<Buffer>>();

/** Follows redirects by hand (the provider may hand over to a CDN host), checking every hop against the allowed hosts. */
async function fetchRemote(start: URL, allowedHosts: string[]): Promise<Buffer> {
  let url = start;
  for (let hop = 0; hop <= SOURCE_MAX_REDIRECTS; hop += 1) {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(SOURCE_FETCH_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const next = parseAllowedSource(new URL(response.headers.get('location') ?? '', url).href, allowedHosts);
      if (!next) throw new IiifSourceError('Source redirects to a host that is not allowed');
      url = next;
      continue;
    }
    if (!response.ok) throw new IiifSourceError(`Source answered ${response.status}`);

    const declaredLength = Number(response.headers.get('content-length'));
    if (declaredLength > SOURCE_MAX_BYTES) throw new IiifSourceError('Source is too large');

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > SOURCE_MAX_BYTES) throw new IiifSourceError('Source is too large');
    return bytes;
  }
  throw new IiifSourceError('Source redirects too often');
}

async function readLogo(assetKey: string): Promise<Buffer> {
  const raw = await useStorage('assets:server').getItemRaw<Uint8Array>(assetKey);
  if (!raw) throw new IiifSourceError(`Logo asset not found: ${assetKey}`);
  return Buffer.from(raw);
}

function loadSource(source: IiifSource): Promise<Buffer> {
  const key = source.kind === 'remote' ? source.url.href : source.assetKey;
  let pending = recentSources.get(key);
  if (!pending) {
    pending = source.kind === 'remote' ? fetchRemote(source.url, source.allowedHosts) : readLogo(source.assetKey);
    recentSources.set(key, pending);
    // A failed load is not kept; the oldest entry leaves once the list is full.
    pending.catch(() => recentSources.delete(key));
    if (recentSources.size > SOURCE_CACHE_MAX_ENTRIES) {
      recentSources.delete(recentSources.keys().next().value as string);
    }
  }
  return pending;
}

export async function readIiifSourceSize(source: IiifSource): Promise<IiifSize> {
  const { width, height } = await sharp(await loadSource(source)).metadata();
  if (!width || !height) throw new IiifSourceError('Source is not a readable image');
  return { width, height };
}

export async function renderIiifImage(source: IiifSource, width: number, format: IiifFormat): Promise<Buffer> {
  const resized = sharp(await loadSource(source)).resize({ width, withoutEnlargement: true });
  return format === 'webp'
    ? resized.webp({ quality: WEBP_QUALITY }).toBuffer()
    : resized.jpeg({ quality: JPEG_QUALITY }).toBuffer();
}
