export type FilmRelatedAuthorityResource = {
    category?: string;
    id?: string;
};

export type FilmRelatedNamedResource = {
    category?: string;
    has_name?: string;
    has_alternate_name?: string[];
    same_as?: FilmRelatedAuthorityResource[];
};

export type FilmRelatedAgent = {
    category?: string;
    has_name?: string;
    type?: string;
};

export type FilmRelatedActivity = {
    category?: string;
    type?: string;
    has_agent?: FilmRelatedAgent[];
};

export type FilmRelatedEvent = {
    category?: string;
    type?: string;
    has_date?: string;
    located_in?: FilmRelatedNamedResource[];
    has_activity?: FilmRelatedActivity[];
};

export type FilmRelatedExtent = {
    has_dimension?: string;
    has_unit?: string;
    has_value?: string;
    has_precision?: string;
};

export type FilmRelatedPhysicalCharacteristics = {
    has_name?: string;
    has_extent?: FilmRelatedExtent[];
    has_material?: FilmRelatedNamedResource[];
    has_technique?: FilmRelatedNamedResource[];
    has_note?: string[];
};

export type FilmRelatedMediaResource = {
    has_webresource?: string;
    has_alternative_text?: string;
    has_rights_statement?: string;
    has_event?: FilmRelatedEvent[];
};

export type FilmRelatedCollection = {
    has_name?: string;
    has_webresource?: string[];
};

export type FilmRelatedRecordReference = {
    has_identifier?: FilmRelatedAuthorityResource[];
    has_primary_title?: {
        has_name?: string;
        type?: string;
    };
};

// FilmRelatedMaterial as defined on the av-efi-schema branch
// film-related-materials-extension.
export type FilmRelatedMaterialRecord = FilmRelatedRecordReference & {
    category?: string;
    type?: string;
    has_record_type?: string;
    has_access_status?: string;
    described_by?: {
        has_issuer_id?: string;
        has_issuer_name?: string;
        has_source_key?: string[];
    };
    is_part_of?: FilmRelatedRecordReference[];
    is_part_of_collection?: FilmRelatedCollection;
    is_film_related_material_of?: FilmRelatedRecordReference[];
    has_object_type?: FilmRelatedNamedResource[];
    has_physical_characteristics?: FilmRelatedPhysicalCharacteristics[];
    has_mediaresource?: FilmRelatedMediaResource;
    has_webresource?: string[];
    has_event?: FilmRelatedEvent[];
    has_subject?: FilmRelatedNamedResource[];
    has_note?: string[];
};

export type DisplayFilmRelatedMaterial = FilmRelatedMaterialRecord & {
    handle: string;
};

export type FilmRelatedMaterialsResponse = {
    materials: DisplayFilmRelatedMaterial[];
};

export function useFilmRelatedMaterials(workVariantId: () => string, enabled: () => boolean) {
  return useAsyncData<DisplayFilmRelatedMaterial[]>(
    () => `film-related-materials:${enabled() ? workVariantId() : ''}`,
    async () => {
      if (!enabled() || !workVariantId()) return [];

      const response: FilmRelatedMaterialsResponse = await $fetch(
        `/api/film-related-materials/${workVariantId()}`
      );
      return response.materials;
    },
    { server: false, lazy: true, default: () => [] }
  );
}
