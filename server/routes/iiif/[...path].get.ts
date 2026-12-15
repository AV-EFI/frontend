import { createError, defineEventHandler, getRequestURL, setResponseHeader } from 'h3';
import { IIIF_PATH_PREFIX } from '../../../utils/iiif';
import { IiifSourceError, readIiifSourceSize, renderIiifImage } from '../../utils/iiif/image';
import {
  buildIiifInfo,
  IIIF_CACHE_MAX_AGE_SECONDS,
  listIiifSizes,
  parseIiifPath,
  resolveIiifWidth,
} from '../../utils/iiif/request';
import { resolveIiifSource } from '../../utils/iiif/source';

const CONTENT_TYPES = { webp: 'image/webp', jpg: 'image/jpeg' } as const;

/**
 * IIIF Image API for scaled copies of data-provider images and institution logos. Originals stay
 * with the providers. Interim until the backend image service answers the same URLs.
 */
export default defineEventHandler(async (event) => {
  const requestUrl = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true });
  const request = parseIiifPath(requestUrl.pathname);
  if (!request) throw createError({ statusCode: 404, statusMessage: 'Not found' });

  const { sourceHosts } = useRuntimeConfig(event).iiif;
  const source = await resolveIiifSource(request.identifier, sourceHosts.split(',').map((host) => host.trim()));
  if (!source) throw createError({ statusCode: 404, statusMessage: 'Not found' });

  setResponseHeader(event, 'Access-Control-Allow-Origin', '*');
  setResponseHeader(event, 'Cache-Control', `public, max-age=${IIIF_CACHE_MAX_AGE_SECONDS}`);

  try {
    const sourceSize = await readIiifSourceSize(source);

    if (request.kind === 'info') {
      const serviceId = `${requestUrl.origin}${IIIF_PATH_PREFIX}/${encodeURIComponent(request.identifier)}`;
      setResponseHeader(event, 'Content-Type', 'application/ld+json;profile="http://iiif.io/api/image/3/context.json"');
      return buildIiifInfo(serviceId, sourceSize);
    }

    const width = resolveIiifWidth(request.width, listIiifSizes(sourceSize.width, sourceSize.height));
    if (!width) throw createError({ statusCode: 400, statusMessage: 'Image size not allowed' });

    setResponseHeader(event, 'Content-Type', CONTENT_TYPES[request.format]);
    return await renderIiifImage(source, width, request.format);
  } catch (error) {
    if (error instanceof IiifSourceError || (error instanceof Error && error.name === 'TimeoutError')) {
      throw createError({ statusCode: 502, statusMessage: 'Image source not available' });
    }
    throw error;
  }
});
