import { IIIF_FORMATS, IIIF_PATH_PREFIX, IIIF_SIZE_WIDTHS, type IiifFormat } from '../../../utils/iiif';

export const IIIF_CACHE_MAX_AGE_SECONDS = 86400;

export type IiifRequest =
  | { kind: 'info'; identifier: string }
  | { kind: 'image'; identifier: string; width: number | 'max'; format: IiifFormat };

export type IiifSize = { width: number; height: number };

const SIZE_PATTERN = /^(?:(\d+),|max)$/;
const QUALITY_FORMAT_PATTERN = /^default\.([a-z]+)$/;

/**
 * Accepts the info document and `full/{width},/0/default.{format}` only: no region, no rotation,
 * no quality change. Everything else is a 404, so the service cannot be used to edit images.
 */
export function parseIiifPath(pathname: string): IiifRequest | undefined {
  if (!pathname.startsWith(`${IIIF_PATH_PREFIX}/`)) return undefined;

  const [encodedIdentifier, ...rest] = pathname.slice(IIIF_PATH_PREFIX.length + 1).split('/');
  let identifier: string;
  try {
    identifier = decodeURIComponent(encodedIdentifier ?? '');
  } catch {
    return undefined;
  }
  if (!identifier) return undefined;

  if (rest.length === 1 && rest[0] === 'info.json') return { kind: 'info', identifier };

  const [region, size, rotation, qualityAndFormat] = rest;
  if (rest.length !== 4 || region !== 'full' || rotation !== '0') return undefined;

  const sizeMatch = SIZE_PATTERN.exec(size ?? '');
  const format = QUALITY_FORMAT_PATTERN.exec(qualityAndFormat ?? '')?.[1];
  if (!sizeMatch || !IIIF_FORMATS.includes(format as IiifFormat)) return undefined;

  return {
    kind: 'image',
    identifier,
    width: sizeMatch[1] ? Number(sizeMatch[1]) : 'max',
    format: format as IiifFormat,
  };
}

/**
 * Allowed widths that do not enlarge the source. A source narrower than the largest allowed width
 * is also offered at its own width, so small originals stay available at full size.
 */
export function listIiifSizes(sourceWidth: number, sourceHeight: number): IiifSize[] {
  const largestWidth = Math.max(...IIIF_SIZE_WIDTHS);
  const widths: number[] = IIIF_SIZE_WIDTHS.filter((width) => width <= sourceWidth);
  if (sourceWidth < largestWidth && !widths.includes(sourceWidth)) widths.push(sourceWidth);
  return widths.map((width) => ({ width, height: Math.round((sourceHeight * width) / sourceWidth) }));
}

/** Resolves `max` to the largest offered width; undefined when the width is not offered. */
export function resolveIiifWidth(requested: number | 'max', sizes: IiifSize[]): number | undefined {
  if (requested === 'max') return sizes[sizes.length - 1]?.width;
  return sizes.some((size) => size.width === requested) ? requested : undefined;
}

export function buildIiifInfo(serviceId: string, source: IiifSize) {
  return {
    '@context': 'http://iiif.io/api/image/3/context.json',
    id: serviceId,
    type: 'ImageService3',
    protocol: 'http://iiif.io/api/image',
    profile: 'level1',
    width: source.width,
    height: source.height,
    sizes: listIiifSizes(source.width, source.height),
    extraFormats: IIIF_FORMATS.filter((format) => format !== 'jpg'),
  };
}
