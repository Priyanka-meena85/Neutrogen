/**
 * Derives an honest, product-specific organic/quality claim from its actual
 * certifications array instead of a blanket "USDA & EU Organic Ready" label
 * that was previously shown on every product regardless of what it is really
 * certified for.
 */
export function organicClaim(certifications = []) {
  const certs = certifications || [];
  // Match by substring, not exact equality: seed data phrases this two ways
  // ("USDA Organic" + "EU Organic" as separate entries, or combined as a
  // single "USDA / EU Organic Ready" entry), and both must be recognized.
  const hasUsda = certs.some((c) => /usda/i.test(c));
  const hasEu = certs.some((c) => /\beu\b/i.test(c) && /organic/i.test(c));

  if (hasUsda && hasEu) return 'USDA & EU Organic Certified';
  if (hasUsda) return 'USDA Organic Certified';
  if (hasEu) return 'EU Organic Certified';
  if (certs.length > 0) return certs[0];
  return 'Certification details on request';
}
