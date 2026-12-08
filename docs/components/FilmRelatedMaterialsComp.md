# `FilmRelatedMaterialsComp.vue`

Written from the source on 2026-12-01. Verify behavior against the source component and matching tests before changing implementation. Decisions and open points: [fbm-concept.md](../ux/fbm-concept.md).

- Source: `components/detail/FilmRelatedMaterialsComp.vue`
- Matching tests:
  - `tests/unit/components/film-related-materials.spec.ts`
  - `tests/unit/source-guards/film-related-materials-a11y.contract.spec.ts`
  - `tests/unit/server/film-related-materials.spec.ts` (data selection behind the API route)

## Data Flow

`WorkViewCompAVefi.vue` loads the materials with `useFilmRelatedMaterials` (client only, only when `enableFilmrelated` is set) from `/api/film-related-materials/[prefix]/[id]`, uses their number for the tab and passes them to this component. The route reads the schema mockup through `server/utils/filmRelatedMaterials.ts` (reads `server/assets/avefi-mockup-2026-11-12.json` on first request).

## Props

- `materials`: `DisplayFilmRelatedMaterial[]`

## Behavior

- List with search, filters (material type, record type, institution by ISIL), sorting and pagination.
- Each card shows the media file or a placeholder, record type and category, title, parent title, a list of facts and the subjects. A media file that fails to load is replaced by the placeholder.
- The inventory number is not displayed.
- Fact rows are labelled through schema attribute names (`has_source_key`, `has_material`, …). The frontend locales hold no labels of their own for attributes used only here; without a message the name shows as delivered.
- Schema values without a message stay as delivered. One notice in the panel header (`filmRelatedMaterialsTranslationNotice`) says so for the whole section; single attributes are not marked (decided 2026-12-03).
- The external link points to the data provider's `has_webresource`. Media file and link URLs pass through `safeHref`.

## Emits

None.

## Local Imports

- `~/utils/safeUrl`
- `~/composables/useFilmRelatedMaterials` (types only)
