/**
 * Contract between the frontend and whatever serves images under `/iiif`.
 * Today a Nitro route answers (server/routes/iiif); later the backend image service can
 * answer the same URLs without any change in components (AVefi-Issues #244, Lösung 2).
 */
export const IIIF_PATH_PREFIX = '/iiif';

/** The only widths the service renders; larger requests are refused. */
export const IIIF_SIZE_WIDTHS = [64, 192, 384, 768] as const;

export const IIIF_FORMATS = ['webp', 'jpg'] as const;
export type IiifFormat = typeof IIIF_FORMATS[number];

/** Logo of a data provider next to its name: shown at about 28px, so 64px covers high-density screens. */
export const IIIF_LOGO_ICON_WIDTH = 64;

/** Thumbnail of a film-related material: four times the 6rem (96px) box, covers high-density screens. */
export const IIIF_THUMBNAIL_WIDTH = 384;

/**
 * IIIF Image API: `{prefix}/{identifier}/{region}/{size}/{rotation}/{quality}.{format}`.
 * `max` is the largest size the service offers for the image.
 */
export function iiifImageUrl(identifier: string, width: number | 'max', format: IiifFormat = 'webp'): string {
  const size = width === 'max' ? 'max' : `${width},`;
  return `${IIIF_PATH_PREFIX}/${encodeURIComponent(identifier)}/full/${size}/0/default.${format}`;
}
