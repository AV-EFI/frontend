import issuerImages from '~/data/issuer-images.json';
import { iiifImageUrl } from '~/utils/iiif';

const pidByIssuerId = new Map<string, string>(
  Object.entries(issuerImages.mappings).map(([issuerId, { pid }]) => [issuerId, pid]),
);

/** Logo of a data provider from the IIIF image service; undefined if the provider has no PID yet. */
export function getIssuerLogoSrc(issuerId: string | null | undefined, width: number | 'max'): string | undefined {
  const pid = issuerId ? pidByIssuerId.get(issuerId) : undefined;
  return pid ? iiifImageUrl(pid, width) : undefined;
}
