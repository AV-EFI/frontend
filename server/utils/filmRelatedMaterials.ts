import type {
  DisplayFilmRelatedMaterial,
  FilmRelatedMaterialRecord,
} from '../../composables/useFilmRelatedMaterials';

export type MockupEntry = {
  has_record: FilmRelatedMaterialRecord;
};

const MOCKUP_ASSET_KEY = 'server:avefi-mockup-2026-11-12.json';

const normalizeHandle = (handle: string) => handle.trim().toLowerCase();

const getAVefiHandle = (record: FilmRelatedMaterialRecord) =>
  record.has_identifier?.find((identifier) => identifier.category === 'avefi:AVefiResource')?.id;

export function selectFilmRelatedMaterials(
  entries: MockupEntry[],
  workVariantId: string,
): DisplayFilmRelatedMaterial[] {
  const normalizedWorkVariantId = normalizeHandle(workVariantId);
  if (!normalizedWorkVariantId) return [];

  return entries.flatMap(({ has_record: record }) => {
    const handle = getAVefiHandle(record);
    const isRelated = record.category === 'avefi:FilmRelatedMaterial'
      && record.is_film_related_material_of?.some((work) =>
        work.has_identifier?.some((identifier) =>
          normalizeHandle(identifier.id || '') === normalizedWorkVariantId));

    return handle && isRelated ? [{ ...record, handle }] : [];
  });
}

let mockupEntries: Promise<MockupEntry[]> | undefined;

// The mockup is 8 MB. Reading it as a server asset on first request keeps it out of the
// bundle graph, which exhausted the heap of the dev server in CI when it was imported.
function loadMockupEntries(): Promise<MockupEntry[]> {
  mockupEntries ??= (async () => {
    const raw: unknown = await useStorage('assets:').getItem(MOCKUP_ASSET_KEY);
    if (raw == null) throw new Error(`Server asset not found: ${MOCKUP_ASSET_KEY}`);
    const parsed = typeof raw === 'string'
      ? JSON.parse(raw)
      : raw instanceof Uint8Array ? JSON.parse(new TextDecoder().decode(raw)) : raw;
    return parsed as MockupEntry[];
  })().catch((error) => {
    mockupEntries = undefined;
    throw error;
  });
  return mockupEntries;
}

export async function getFilmRelatedMaterialsForWork(workVariantId: string): Promise<DisplayFilmRelatedMaterial[]> {
  return selectFilmRelatedMaterials(await loadMockupEntries(), workVariantId);
}
