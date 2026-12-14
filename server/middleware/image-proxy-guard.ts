import { createError, defineEventHandler } from 'h3';
import { MATERIAL_PREVIEW } from '../../utils/imagePresets';

const IPX_PREFIX = '/_ipx/';
const { width, height, fit, format } = MATERIAL_PREVIEW;
const ALLOWED_MODIFIERS = [`f_${format}`, `fit_${fit}`, `s_${width}x${height}`].sort().join('&');

/**
 * The image proxy resizes to whatever its URL asks for. Only the preview size the frontend
 * uses is allowed, so nobody can make the server compute large images (AVefi-Issues #244).
 */
export default defineEventHandler((event) => {
  if (!event.path.startsWith(IPX_PREFIX)) return;

  const modifiers = event.path.slice(IPX_PREFIX.length).split('/')[0] ?? '';
  if (modifiers.split(/[&,]/).sort().join('&') !== ALLOWED_MODIFIERS) {
    throw createError({ statusCode: 400, statusMessage: 'Image size not allowed' });
  }
});
