/* eslint-disable @typescript-eslint/no-explicit-any */
import { defineEventHandler, getRequestURL } from 'h3';
import { $fetch } from 'ofetch';
import { resolveSearchBackend, searchPayload } from '~/server/utils/searchBackend';

function parseSearchResult(response: any) {
  return (
    response?.results?.[0]
    || response?.responses?.[0]
    || response?.[0]
    || null
  );
}

function errorStatus(error: any): number | null {
  return error?.response?.status || error?.status || error?.statusCode || null;
}

async function searchBackend(searchUrl: string, indexName: string, params: Record<string, unknown>) {
  const payload = searchPayload(indexName, params);

  try {
    const response = await $fetch<any>(searchUrl, {
      method: 'POST',
      body: payload,
    });

    return parseSearchResult(response);
  } catch (firstError: any) {
    if (errorStatus(firstError) !== 422) {
      throw firstError;
    }

    const response = await $fetch<any>(searchUrl, {
      method: 'POST',
      body: { requests: payload },
    });

    return parseSearchResult(response);
  }
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const origin = getRequestURL(event).origin;
  const { searchUrl, indexName } = resolveSearchBackend(config, origin);

  const result = await searchBackend(searchUrl, indexName, {
    hitsPerPage: 0,
    facets: ['has_issuer_name'],
  });

  return {
    success: true,
    counts: {
      works: Number(result?.nbWorks ?? result?.nbHits ?? 0),
      manifestations: Number(result?.nbManifestations ?? 0),
      items: Number(result?.nbItems ?? 0),
    },
    updatedAt: new Date().toISOString(),
  };
});
