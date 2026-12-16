import { getRequestURL } from 'h3';
import { $fetch } from 'ofetch';
import topIssuersData from '~/data/top-issuers.json';
import { resolveSearchBackend, searchPayload } from '~/server/utils/searchBackend';

// `defineCachedEventHandler` is a Nitro auto-import (see .nuxt/types/nitro-imports.d.ts);
// it is not exported by '#imports' under this project's app-level tsconfig, so it's used
// here as the ambient global Nitro provides at runtime instead of being imported.

interface Issuer {
  name: string;
  id: string | null;
  doc_count: number;
  category_counts: {
    'avefi:WorkVariant': number;
    'avefi:Manifestation': number;
    'avefi:Item': number;
  };
}

interface SearchResult {
  hits?: Array<{
    manifestations?: Array<{
      has_record?: {
        described_by?: {
          has_issuer_name?: string;
          has_issuer_id?: string;
        };
      };
    }>;
  }>;
  facets?: {
    has_issuer_name?: Record<string, number>;
  };
  nbWorks?: number;
  nbManifestations?: number;
  nbItems?: number;
}

async function searchBackend(searchUrl: string, indexName: string, params: Record<string, unknown>) {
  const response = await $fetch<{ results?: SearchResult[] }>(searchUrl, {
    method: 'POST',
    body: searchPayload(indexName, params),
  });

  return response?.results?.[0];
}

function extractIssuerId(result: SearchResult | undefined, issuerName: string): string | null {
  for (const hit of result?.hits || []) {
    for (const manifestation of hit?.manifestations || []) {
      const describedBy = manifestation?.has_record?.described_by;
      if (describedBy?.has_issuer_name === issuerName && describedBy?.has_issuer_id) {
        return describedBy.has_issuer_id;
      }
    }
  }

  return null;
}

export default defineCachedEventHandler(async (event) => {
  const config = useRuntimeConfig();

  // In local dev, use live backend data by default.
  // Set TOP_ISSUERS_USE_STATIC=true to force deterministic generated data.
  const useStaticInDev = process.env.TOP_ISSUERS_USE_STATIC === 'true';
  if (process.dev && useStaticInDev) {
    return topIssuersData;
  }

  const origin = getRequestURL(event).origin;
  const { searchUrl, indexName } = resolveSearchBackend(config, origin);
  const issuerLimit = Number(process.env.TOP_ISSUERS_LIMIT || 10);

  try {
    const facetResult = await searchBackend(searchUrl, indexName, {
      hitsPerPage: 0,
      facets: ['has_issuer_name'],
    });

    const issuerNames = Object.entries(facetResult?.facets?.has_issuer_name || {})
      .sort(([, left], [, right]) => Number(right) - Number(left))
      .slice(0, issuerLimit)
      .map(([name]) => name);

    const issuers: Issuer[] = [];

    for (const issuerName of issuerNames) {
      const result = await searchBackend(searchUrl, indexName, {
        hitsPerPage: 5,
        facetFilters: [[`has_issuer_name:${issuerName}`]],
      });
      const manifestationCount = result?.nbManifestations ?? 0;

      issuers.push({
        name: issuerName,
        id: extractIssuerId(result, issuerName),
        doc_count: manifestationCount,
        category_counts: {
          'avefi:WorkVariant': result?.nbWorks ?? 0,
          'avefi:Manifestation': manifestationCount,
          'avefi:Item': result?.nbItems ?? 0,
        },
      });
    }

    return {
      generated_at: new Date().toISOString(),
      issuers,
    };
  } catch (error) {
    console.error('[top-issuers] search backend query failed', error);
    return topIssuersData;
  }
}, {
  // Cache for one day by default.
  // Override via TOP_ISSUERS_CACHE_MAX_AGE_SECONDS (e.g. 300, 3600, 86400).
  maxAge: Number(process.env.TOP_ISSUERS_CACHE_MAX_AGE_SECONDS || 86400),
  // When cache expires, block and fetch fresh backend values before responding.
  swr: false,
});
