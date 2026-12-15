import { getMaterialImageSource } from '../filmRelatedMaterials';

export type IiifSource =
  | { kind: 'remote'; url: URL; allowedHosts: string[] }
  | { kind: 'logo'; assetKey: string };

/** Institution logos by data provider PID, kept as server assets until the backend delivers them (#60). */
const LOGO_ASSET_BY_PID: Record<string, string> = {
  '21.11155/HDF': 'institution-logos/hdf.jpg',
  '21.11155/TIB': 'institution-logos/tib.png',
  '21.11155/FMD': 'institution-logos/fmd.png',
  '21.11155/SDK': 'institution-logos/sdk.png',
};

/** Only https sources on the configured hosts are fetched, so identifiers cannot reach other servers. */
export function parseAllowedSource(value: string, allowedHosts: string[]): URL | undefined {
  try {
    const url = new URL(value);
    const isPlainHttps = url.protocol === 'https:' && !url.username && !url.password;
    return isPlainHttps && allowedHosts.includes(url.host) ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Identifiers are handles: the data provider PID for an institution logo, the AVefi handle for
 * a film-related material. The backend replaces this lookup; the identifiers stay the same.
 */
export async function resolveIiifSource(identifier: string, allowedHosts: string[]): Promise<IiifSource | undefined> {
  const logoAssetKey = LOGO_ASSET_BY_PID[identifier];
  if (logoAssetKey) return { kind: 'logo', assetKey: logoAssetKey };

  const source = await getMaterialImageSource(identifier);
  const url = source ? parseAllowedSource(source, allowedHosts) : undefined;
  return url ? { kind: 'remote', url, allowedHosts } : undefined;
}
