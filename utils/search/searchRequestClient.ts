/**
 * Wraps the backend search client for InstantSearch: adapts the request parameters to the
 * backend and replaces failed or invalid responses with empty results.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

type SearchRequest = { params?: Record<string, any>; [key: string]: unknown };

export type FacetSuggestionResponse = {
  success: boolean;
  suggestions?: Array<{ text: string; count?: number }>;
};

export type SearchRequestClientOptions = {
  fetchFacetSuggestions: (body: Record<string, unknown>) => Promise<FacetSuggestionResponse>;
  /** Called with `true` when the backend failed and with `false` when it answered again. */
  onBackendError: (failed: boolean) => void;
  onSearchUpdated: (ok: boolean, requestCount: number) => void;
};

function convertNumericFilters(numericFilters: unknown) {
  const result: Record<string, Record<string, number>> = {};
  if (!Array.isArray(numericFilters)) return result;

  for (const rawFilter of numericFilters) {
    if (typeof rawFilter !== 'string') continue;

    const match = rawFilter.match(/^(.+?)(<=|>=|=|<|>)(-?\d+(?:\.\d+)?)$/);
    const field = match?.[1]?.trim();
    const operator = match?.[2];
    const value = Number(match?.[3]);
    if (!field || !operator || !Number.isFinite(value)) continue;

    (result[field] ??= {})[operator] = value;
  }

  return result;
}

function normalizeQuery(params: Record<string, any>) {
  if (!Object.prototype.hasOwnProperty.call(params, 'query')) return;

  const query = Array.isArray(params.query) ? params.query[0] : params.query;
  if (query === undefined || query === null || String(query).trim() === '') {
    delete params.query;
    return;
  }

  params.query = String(query);
}

function rewriteRequests(requests: SearchRequest[]) {
  return requests.map((request) => {
    const params: Record<string, any> = { ...(request.params || {}) };
    normalizeQuery(params);

    if (params.facetName) {
      params.facets ||= [params.facetName];
      if (params.facetQuery && String(params.query ?? '').trim() === '') {
        params.query = String(params.facetQuery);
      }
    }

    if (params.numericFilters) {
      const converted = convertNumericFilters(params.numericFilters);
      if (Object.keys(converted).length > 0) {
        params['numeric-refinements'] = { ...(params['numeric-refinements'] || {}), ...converted };
      }
      delete params.numericFilters;
    }

    return { ...request, params };
  });
}

function emptySearchResult(request: SearchRequest) {
  const params = request?.params || {};
  const page = Number(params.page ?? 0);
  const hitsPerPage = Number(params.hitsPerPage ?? 20);

  return {
    hits: [],
    nbHits: 0,
    nbSortedHits: 0,
    nbPages: 0,
    page: Number.isFinite(page) ? page : 0,
    hitsPerPage: Number.isFinite(hitsPerPage) ? hitsPerPage : 20,
    processingTimeMS: 0,
    exhaustiveNbHits: true,
    exhaustiveFacetsCount: true,
    query: params.query || '',
    params: '',
    facets: {},
    renderingContent: { facetOrdering: { facets: { order: [] }, values: {} } },
    nbManifestations: 0,
    nbItems: 0,
  };
}

function emptyFacetSearchResult(request: SearchRequest) {
  return {
    facetHits: [] as Array<{ value: string; highlighted: string; count: number }>,
    exhaustiveFacetsCount: true,
    processingTimeMS: 0,
    params: new URLSearchParams((request?.params || {}) as Record<string, string>).toString(),
  };
}

/** Accepts both a facet search result and a regular search result with facet buckets. */
function normalizeFacetSearchResult(result: any, request: SearchRequest) {
  if (Array.isArray(result?.facetHits)) return result;

  const facetName = request?.params?.facetName;
  const attribute = typeof facetName === 'string' && facetName
    ? facetName
    : Object.keys(result?.facets || {})[0] || '';
  const buckets = result?.facets?.[attribute] || {};
  const query = String(request?.params?.facetQuery || '').trim().toLowerCase();

  const facetHits = Object.entries(buckets)
    .map(([value, count]) => ({ value, highlighted: value, count: Number(count || 0) }))
    .filter(hit => !query || hit.value.toLowerCase().includes(query));

  return { ...emptyFacetSearchResult(request), ...result, facetHits };
}

function normalizeFacetSearchResponse(response: any, requests: SearchRequest[]) {
  const results = Array.isArray(response)
    ? response
    : Array.isArray(response?.results) ? response.results : [];

  return requests.map((request, index) =>
    normalizeFacetSearchResult(results[index] || emptyFacetSearchResult(request), request));
}

export function createSearchRequestClient(parent: any, options: SearchRequestClientOptions) {
  async function suggestFacetValues(request: SearchRequest) {
    const params = request?.params || {};
    const facetName = typeof params.facetName === 'string' ? params.facetName : '';
    const facetQuery = String(params.facetQuery || '').trim();
    if (!facetName || !facetQuery) return null;

    const response = await options.fetchFacetSuggestions({
      mode: 'facet',
      facetAttr: facetName,
      query: facetQuery,
      size: Number(params.maxFacetHits || 10),
    });
    if (!response?.success) return emptyFacetSearchResult(request);

    return {
      ...emptyFacetSearchResult(request),
      facetHits: (response.suggestions || []).map(suggestion => ({
        value: suggestion.text,
        highlighted: suggestion.text,
        count: Number(suggestion.count || 0),
      })),
    };
  }

  return {
    ...parent,

    async search(requests: SearchRequest[]) {
      const rewritten = rewriteRequests(requests);
      const fail = () => {
        options.onBackendError(true);
        options.onSearchUpdated(false, rewritten.length);
        return { results: rewritten.map(emptySearchResult) };
      };

      try {
        const response = await parent.search(rewritten);

        if (!Array.isArray(response?.results)) {
          console.error('[search] Backend returned an invalid search response', response);
          return fail();
        }

        options.onBackendError(false);
        options.onSearchUpdated(true, rewritten.length);
        return response;
      } catch (error) {
        console.error('[search] Backend search request failed', error);
        return fail();
      }
    },

    async searchForFacetValues(requests: SearchRequest[]) {
      const rewritten = rewriteRequests(requests);

      try {
        const suggestions = await Promise.all(rewritten.map(suggestFacetValues));
        if (suggestions.some(Boolean)) {
          options.onBackendError(false);
          return rewritten.map((request, index) => suggestions[index] || emptyFacetSearchResult(request));
        }

        const response = typeof parent.searchForFacetValues === 'function'
          ? await parent.searchForFacetValues(rewritten)
          : await parent.search(rewritten);

        options.onBackendError(false);
        return normalizeFacetSearchResponse(response, rewritten);
      } catch (error) {
        console.error('[search] Backend facet-value search request failed', error);
        options.onBackendError(true);
        return normalizeFacetSearchResponse([], rewritten);
      }
    },
  };
}
