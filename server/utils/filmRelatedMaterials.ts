import mockup from '../../assets/data/avefi-mockup-2026-11-12.json';
import type {
  DisplayFilmRelatedMaterial,
  FilmRelatedMaterialRecord,
} from '../../composables/useFilmRelatedMaterials';

type MockupEntry = {
    has_record: FilmRelatedMaterialRecord;
};

const normalizeHandle = (handle: string) => handle.trim().toLowerCase();

const getAVefiHandle = (record: FilmRelatedMaterialRecord) =>
  record.has_identifier?.find((identifier) => identifier.category === 'avefi:AVefiResource')?.id;

export function getFilmRelatedMaterialsForWork(workVariantId: string): DisplayFilmRelatedMaterial[] {
  const normalizedWorkVariantId = normalizeHandle(workVariantId);
  if (!normalizedWorkVariantId) return [];

  return (mockup as unknown as MockupEntry[]).flatMap(({ has_record: record }) => {
    const handle = getAVefiHandle(record);
    const isRelated = record.category === 'avefi:FilmRelatedMaterial'
            && record.is_film_related_material_of?.some((work) =>
              work.has_identifier?.some((identifier) =>
                normalizeHandle(identifier.id || '') === normalizedWorkVariantId));

    return handle && isRelated ? [{ ...record, handle }] : [];
  });
}
