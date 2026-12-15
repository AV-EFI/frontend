import { describe, expect, test } from 'vitest';
import issuerImages from '../../../data/issuer-images.json';
import { getIssuerLogoSrc } from '../../../utils/issuerLogo';

describe('getIssuerLogoSrc', () => {
  test.each(Object.entries(issuerImages.mappings))('addresses the logo of %s by its data provider PID', (issuerId, { pid }) => {
    expect(getIssuerLogoSrc(issuerId, 64)).toBe(`/iiif/${encodeURIComponent(pid)}/full/64,/0/default.webp`);
    expect(getIssuerLogoSrc(issuerId, 'max')).toBe(`/iiif/${encodeURIComponent(pid)}/full/max/0/default.webp`);
  });

  test.each([undefined, null, '', 'https://w3id.org/isil/DE-0000'])('has no logo for %s', (issuerId) => {
    expect(getIssuerLogoSrc(issuerId, 64)).toBeUndefined();
  });
});
