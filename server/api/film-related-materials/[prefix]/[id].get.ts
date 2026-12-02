import { createError, defineEventHandler } from 'h3';
import type { FilmRelatedMaterialsResponse } from '../../../../composables/useFilmRelatedMaterials';
import { getFilmRelatedMaterialsForWork } from '../../../utils/filmRelatedMaterials';

// Serves the schema mockup until a backend for film-related materials exists.
export default defineEventHandler(async (event): Promise<FilmRelatedMaterialsResponse> => {
  const { prefix, id } = event.context.params || {};

  if (!prefix || !id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing required parameters: prefix and id' });
  }

  return { materials: await getFilmRelatedMaterialsForWork(`${prefix}/${id}`) };
});
