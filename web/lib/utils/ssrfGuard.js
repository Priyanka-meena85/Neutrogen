import net from 'net';

const PRIVATE_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0',
  '::1',
]);

function isPrivateIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Cloud instance metadata (AWS/GCP/Azure)
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

function isPrivateIp(host) {
  const stripped = host.replace(/^\[|\]$/g, '');
  const version = net.isIP(stripped);
  if (!version) return false;
  if (version === 4) return isPrivateIpv4(stripped);
  const lower = stripped.toLowerCase();
  return (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80:') ||
    lower.startsWith('::ffff:127.') ||
    lower.startsWith('::ffff:10.') ||
    lower.startsWith('::ffff:169.254.') ||
    lower.startsWith('::ffff:192.168.')
  );
}

/**
 * SSRF Guard: Ensures outbound/external URLs target public http(s) hosts only,
 * blocking loopback, private RFC1918 LANs, link-local / cloud metadata IPs, and non-HTTP schemes.
 */
export function isPublicHttpUrl(urlStr) {
  try {
    const parsed = new URL(String(urlStr || '').trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || PRIVATE_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
      return false;
    }
    if (isPrivateIp(hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function assertSafeExternalUrl(urlStr) {
  if (!isPublicHttpUrl(urlStr)) {
    const err = new Error('Blocked unsafe or internal URL by SSRF protection');
    err.status = 400;
    throw err;
  }
  return new URL(urlStr).toString();
}
