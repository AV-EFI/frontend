#!/usr/bin/env ts-node
/**
 * scripts/generate-issuer-data.ts
 * Fetches top issuers from the frontend Search backend and generates a static data file.
 * The data provider PIDs (21.11155/HDF, ...) come from the Elasticsearch index "21.11155",
 * matched to the issuers by ISIL.
 *
 * Usage:
 *   TOP_ISSUERS_BACKEND_BASE="http://localhost:8080/rest/v1" tsx scripts/generate-issuer-data.ts
 *
 * PID lookup: ELASTIC_HOST_PUBLIC (or ELASTIC_HOST_INTERNAL / ELASTIC_HOST), optional
 * ELASTIC_APIKEY and DATA_PROVIDER_PID_INDEX (default "21.11155").
 */
import fs from 'node:fs';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { $fetch } from 'ofetch';

interface Issuer {
    name: string;
    id: string | null;
    pid: string | null;
    doc_count: number;
    category_counts: {
        'avefi:WorkVariant': number;
        'avefi:Manifestation': number;
        'avefi:Item': number;
    };
}

const DEFAULT_BACKEND_BASE = 'http://localhost:8080/rest/v1';
const DEFAULT_INDEX = '21.11155-denormalised-work';
const DEFAULT_SEARCH_PATH = 'frontend/search';
const DEFAULT_PID_INDEX = '21.11155';
const ISIL_URI_PREFIX = 'https://w3id.org/isil/';
const PID_AGENT_TYPE_FIELD = '21.11155/attributedefagenttype';
const PID_ISIL_FIELD = '21.11155/attributedefsameas';
const PID_ISIL_ID_KEY = '21.11155/AttributeDefId';
const PID_LOOKUP_LIMIT = 100;

function loadLocalEnv() {
    const cwd = process.cwd();
    const envFiles = ['.env', '.env.local'];

    for (const file of envFiles) {
        const fullPath = path.resolve(cwd, file);
        if (fs.existsSync(fullPath)) {
            loadEnv({ path: fullPath, override: true });
        }
    }
}

function joinUrl(base: string, pathPart: string) {
    return `${base.replace(/\/+$/, '')}/${pathPart.replace(/^\/+/, '')}`;
}

function resolveBackendBase() {
    const configured =
        process.env.TOP_ISSUERS_BACKEND_BASE ||
        process.env.E2E_BACKEND_BASE ||
        process.env.PUBLIC_AVEFI_ELASTIC_API ||
        process.env.AVEFI_ELASTIC_API ||
        DEFAULT_BACKEND_BASE;

    return configured.startsWith('http')
        ? configured
        : joinUrl('http://localhost:8080', configured);
}

function searchPayload(params: Record<string, unknown>) {
    return [
        {
            indexName: process.env.ELASTIC_INDEX || DEFAULT_INDEX,
            params: {
                query: '',
                page: 0,
                ...params,
            },
        },
    ];
}

function parseSearchResult(response: any) {
    return (
        response?.results?.[0] ||
        response?.responses?.[0] ||
        response?.[0] ||
        null
    );
}

function errorStatus(err: any): number | null {
    return (
        err?.response?.status ||
        err?.status ||
        err?.statusCode ||
        null
    );
}

function errorDetails(err: any): string {
    const status = errorStatus(err);
    const data = err?.data || err?.response?._data;
    const message = err?.message || String(err);
    return `${status ? `[status ${status}] ` : ''}${data ? JSON.stringify(data) : message}`;
}

async function searchBackend(searchUrl: string, params: Record<string, unknown>) {
    const payload = searchPayload(params);

    try {
        const response = await $fetch<any>(searchUrl, {
            method: 'POST',
            body: payload,
        });

        return parseSearchResult(response);
    } catch (firstErr: any) {
        if (errorStatus(firstErr) !== 422) {
            throw firstErr;
        }

        // Some backend variants expect `{ requests: [...] }` instead of `[...]`.
        const response = await $fetch<any>(searchUrl, {
            method: 'POST',
            body: { requests: payload },
        });

        return parseSearchResult(response);
    }
}

function extractIssuerId(result: any, issuerName: string): string | null {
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

type PidsByIssuerId = Map<string, string>;

/** Data provider PIDs from the Elasticsearch index, keyed by the issuer id (ISIL URI). */
async function fetchPidsByIssuerId(): Promise<PidsByIssuerId> {
    const host =
        process.env.ELASTIC_HOST_PUBLIC ||
        process.env.ELASTIC_HOST_INTERNAL ||
        process.env.ELASTIC_HOST;
    if (!host) {
        throw new Error('No Elasticsearch host configured');
    }

    const apiKey = process.env.ELASTIC_APIKEY?.trim();
    const index = process.env.DATA_PROVIDER_PID_INDEX || DEFAULT_PID_INDEX;
    const response = await $fetch<any>(joinUrl(host, `${index}/_search`), {
        method: 'POST',
        headers: apiKey ? { Authorization: `ApiKey ${apiKey}` } : undefined,
        body: {
            size: PID_LOOKUP_LIMIT,
            _source: ['handle', PID_ISIL_FIELD],
            query: { exists: { field: PID_AGENT_TYPE_FIELD } },
        },
    });

    const pids: PidsByIssuerId = new Map();
    for (const hit of response?.hits?.hits || []) {
        const isil = hit?._source?.[PID_ISIL_FIELD]?.[PID_ISIL_ID_KEY];
        const handle = hit?._source?.handle;
        if (isil && handle) {
            pids.set(`${ISIL_URI_PREFIX}${isil}`, handle);
        }
    }
    return pids;
}

function readExistingData(outFile: string): { generated_at?: string; issuers: Array<Partial<Issuer>> } | null {
    if (!fs.existsSync(outFile)) return null;
    try {
        const data = JSON.parse(fs.readFileSync(outFile, 'utf-8'));
        return Array.isArray(data?.issuers) ? data : null;
    } catch {
        return null;
    }
}

/**
 * The PIDs only enrich the issuer list, so a failing lookup must not stop the run or erase
 * PIDs that are already in the file: those are kept instead.
 */
async function loadPidsByIssuerId(existingIssuers: Array<Partial<Issuer>>): Promise<PidsByIssuerId> {
    try {
        return await fetchPidsByIssuerId();
    } catch (err: any) {
        console.warn('[generate-issuer-data] PID lookup failed, keeping existing PIDs:', errorDetails(err));
        return new Map(
            existingIssuers.flatMap((issuer) => (issuer.id && issuer.pid ? [[issuer.id, issuer.pid] as const] : []))
        );
    }
}

/** Backend not reachable: keep the existing file, but still bring its PIDs up to date. */
async function refreshPidsInExistingFile(outFile: string) {
    const existing = readExistingData(outFile);
    if (!existing) return;

    const pids = await loadPidsByIssuerId(existing.issuers);
    let changed = false;
    // Rebuilt in the key order of a fresh run, so a later regeneration does not reorder the file.
    existing.issuers = existing.issuers.map(({ name, id, pid, doc_count, category_counts }) => {
        const currentPid = (id && pids.get(id)) || null;
        changed ||= currentPid !== (pid ?? null);
        return { name, id, pid: currentPid, doc_count, category_counts };
    });

    if (changed) {
        fs.writeFileSync(outFile, JSON.stringify(existing, null, 2), 'utf-8');
        console.log('[generate-issuer-data] Updated data provider PIDs in the existing file.');
    }
}

async function generateIssuerData() {
    loadLocalEnv();
    console.log('[generate-issuer-data] Starting...');

    const backendBase = resolveBackendBase();
    const searchPath = process.env.AVEFI_ELASTIC_API_SEARCH_ENDPOINT || process.env.AVEFI_SEARCH || DEFAULT_SEARCH_PATH;
    const searchUrl = joinUrl(backendBase, searchPath);
    const issuerLimit = Number(process.env.TOP_ISSUERS_LIMIT || 20);
    const outDir = path.resolve(process.cwd(), 'data');
    const outFile = path.join(outDir, 'top-issuers.json');

    console.log(`[generate-issuer-data] Fetching issuer counts from ${searchUrl}`);

    let facetResult: any;
    try {
        facetResult = await searchBackend(searchUrl, {
            hitsPerPage: 0,
            facets: ['has_issuer_name'],
        });
    } catch (err: any) {
        const fallbackAllowed = process.env.TOP_ISSUERS_FALLBACK_TO_EXISTING !== 'false';
        if (fallbackAllowed && fs.existsSync(outFile)) {
            console.warn(
                '[generate-issuer-data] Backend request failed, keeping existing data:',
                errorDetails(err)
            );
            console.warn(`[generate-issuer-data] Using existing file: ${outFile}`);
            await refreshPidsInExistingFile(outFile);
            return;
        }

        console.error('[generate-issuer-data] ERROR while calling Search backend:', errorDetails(err));
        process.exit(1);
    }

    const issuerNames = Object.entries(facetResult?.facets?.has_issuer_name || {})
        .sort(([, left], [, right]) => Number(right) - Number(left))
        .slice(0, issuerLimit)
        .map(([name]) => name);

    if (!issuerNames.length) {
        console.warn('[generate-issuer-data] No issuer facet values returned, nothing to write.');
        process.exit(0);
    }

    const pids = await loadPidsByIssuerId(readExistingData(outFile)?.issuers ?? []);
    const issuers: Issuer[] = [];

    for (const issuerName of issuerNames) {
        const result = await searchBackend(searchUrl, {
            hitsPerPage: 5,
            facetFilters: [[`has_issuer_name:${issuerName}`]],
        });
        const manifestationCount = result?.nbManifestations ?? 0;

        const issuerId = extractIssuerId(result, issuerName);

        issuers.push({
            name: issuerName,
            id: issuerId,
            pid: (issuerId && pids.get(issuerId)) || null,
            doc_count: manifestationCount,
            category_counts: {
                'avefi:WorkVariant': result?.nbWorks ?? 0,
                'avefi:Manifestation': manifestationCount,
                'avefi:Item': result?.nbItems ?? 0,
            },
        });
    }

    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    const data = {
        generated_at: new Date().toISOString(),
        issuers,
    };

    fs.writeFileSync(outFile, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`[generate-issuer-data] Written ${issuers.length} issuers to ${outFile}`);
    console.log('[generate-issuer-data] Top 5:', issuers.slice(0, 5).map(i => i.name));
}

generateIssuerData().catch((err) => {
    console.error('[generate-issuer-data] Unhandled ERROR:', err);
    process.exit(1);
});
