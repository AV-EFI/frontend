import { describe, expect, test } from 'vitest';
import mockup from '~/server/assets/avefi-mockup-2026-11-12.json';
import { type MockupEntry, selectFilmRelatedMaterials } from '~/server/utils/filmRelatedMaterials';

const METROPOLIS = '21.11155/A37FAC2F-2527-4DFE-94FB-5C18D2569406';

const getFilmRelatedMaterialsForWork = (workVariantId: string) =>
  selectFilmRelatedMaterials(mockup as unknown as MockupEntry[], workVariantId);

describe('selectFilmRelatedMaterials', () => {
  test('returns the materials related to a work, keyed by their own PID', () => {
    const materials = getFilmRelatedMaterialsForWork(METROPOLIS);

    expect(materials).toHaveLength(1090);
    expect(new Set(materials.map((material) => material.handle)).size).toBe(materials.length);
    expect(materials.some((material) => material.handle === METROPOLIS)).toBe(false);
  });

  test('matches the work PID case-insensitively', () => {
    expect(getFilmRelatedMaterialsForWork(METROPOLIS.toLowerCase())).toHaveLength(1090);
  });

  test('returns nothing for unknown or empty work PIDs', () => {
    expect(getFilmRelatedMaterialsForWork('21.11155/UNKNOWN')).toEqual([]);
    expect(getFilmRelatedMaterialsForWork(' ')).toEqual([]);
  });
});
