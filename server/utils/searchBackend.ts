/**
 * Where the server reaches the public search API, shared by the statistics endpoints.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

const DEFAULT_INDEX = '21.11155-denormalised-work';
const DEFAULT_SEARCH_PATH = 'frontend/search';

function joinUrl(base: string, pathPart: string) {
  return `${base.replace(/\/+$/, '')}/${pathPart.replace(/^\/+/, '')}`;
}

export function resolveSearchBackend(config: any, origin: string) {
  const configured: string =
    process.env.TOP_ISSUERS_BACKEND_BASE
    || config.public?.PUBLIC_AVEFI_ELASTIC_API
    || config.public?.AVEFI_ELASTIC_API
    || process.env.PUBLIC_AVEFI_ELASTIC_API
    || process.env.AVEFI_ELASTIC_API
    || '/rest/v1';
  const base = configured.startsWith('http') ? configured : joinUrl(origin, configured);
  const searchPath: string =
    config.public?.AVEFI_ELASTIC_API_SEARCH_ENDPOINT
    || config.public?.AVEFI_SEARCH
    || process.env.AVEFI_ELASTIC_API_SEARCH_ENDPOINT
    || process.env.AVEFI_SEARCH
    || DEFAULT_SEARCH_PATH;

  return {
    searchUrl: joinUrl(base, searchPath),
    indexName: String(config.public?.ELASTIC_INDEX || process.env.ELASTIC_INDEX || DEFAULT_INDEX),
  };
}

export function searchPayload(indexName: string, params: Record<string, unknown>) {
  return [{ indexName, params: { query: '', page: 0, ...params } }];
}
