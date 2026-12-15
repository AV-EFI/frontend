/**
 * Contract between the frontend and whatever serves images under `/iiif`.
 * Today a Nitro route answers (server/routes/iiif); later the backend image service can
 * answer the same URLs without any change in components (AVefi-Issues #244, Lösung 2).
 */
export const IIIF_PATH_PREFIX = '/iiif';

/** The only widths the service renders; larger requests are refused. */
export const IIIF_SIZE_WIDTHS = [192, 384, 768] as const;

export const IIIF_FORMATS = ['webp', 'jpg'] as const;
export type IiifFormat = typeof IIIF_FORMATS[number];

/** Thumbnail of a film-related material: four times the 6rem (96px) box, covers high-density screens. */
export const IIIF_THUMBNAIL_WIDTH = 384;

/** IIIF Image API: `{prefix}/{identifier}/{region}/{size}/{rotation}/{quality}.{format}`. */
export function iiifImageUrl(identifier: string, width: number, format: IiifFormat = 'webp'): string {
  return `${IIIF_PATH_PREFIX}/${encodeURIComponent(identifier)}/full/${width},/0/default.${format}`;
}
