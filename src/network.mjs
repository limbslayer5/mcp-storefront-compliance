import { lookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';

export const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 5;

const DENIED_NETS = new net.BlockList();
for (const range of [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '168.63.129.16/32',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.31.196.0/24',
  '192.52.193.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '192.175.48.0/24',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
  '::/128',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
  'ff00::/8',
  '64:ff9b::/96',
  '100::/64',
  '2001::/23',
  '2001:db8::/32',
  '2002::/16',
  '3fff::/20',
  '3ffe::/16',
]) {
  const [base, bits] = range.split('/');
  DENIED_NETS.addSubnet(base, Number(bits), net.isIP(base) === 4 ? 'ipv4' : 'ipv6');
}

export function isPrivateIp(ip) {
  const raw = String(ip || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!raw || raw.includes('%')) return true;
  if (raw.startsWith('::ffff:')) {
    const v4 = raw.slice(7);
    return net.isIPv4(v4) ? DENIED_NETS.check(v4, 'ipv4') : true;
  }
  if (net.isIPv4(raw)) return DENIED_NETS.check(raw, 'ipv4');
  if (net.isIPv6(raw)) return DENIED_NETS.check(raw, 'ipv6') || !/^[23][a-f0-9]{3}:/i.test(raw);
  return true;
}

export function parsePublicUrl(rawUrl, base, allowPrivate = false) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Expected a single non-empty HTTP(S) URL');
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim(), base);
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Expected HTTP(S) URL without embedded credentials');
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  if (
    !allowPrivate &&
    (!host ||
      /(?:^|\.)(?:localhost|local|localdomain|internal|lan|home|arpa|onion|invalid|test)$/.test(host) ||
      (net.isIP(host) && isPrivateIp(host)))
  ) {
    throw new Error(`Blocked local or reserved address: ${host}`);
  }
  return parsed;
}

async function resolveTarget(url, resolveHost, allowPrivate) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const ipFamily = net.isIP(host);
  if (ipFamily) {
    if (!allowPrivate && isPrivateIp(host)) throw new Error(`Blocked private IP: ${host}`);
    return { address: host, family: ipFamily };
  }
  const records = await resolveHost(host, { all: true });
  if (
    !Array.isArray(records) ||
    !records.length ||
    records.some((r) => !net.isIP(r?.address) || (!allowPrivate && isPrivateIp(r.address)))
  ) {
    throw new Error(`Blocked or unresolvable DNS target for ${host}`);
  }
  const preferred = records.find((r) => net.isIPv4(r.address)) || records[0];
  return { address: preferred.address, family: net.isIP(preferred.address) };
}

export async function assertSafeUrl(rawUrl, { allowPrivate = false, resolveHost = lookup } = {}) {
  const parsed = parsePublicUrl(rawUrl, undefined, allowPrivate);
  if (!allowPrivate) await resolveTarget(parsed, resolveHost, false);
  return parsed;
}

function decompressBuffer(buf, encoding) {
  const enc = String(encoding || '').trim().toLowerCase();
  if (!enc || enc === 'identity') return buf;
  if (enc === 'gzip' || enc === 'x-gzip') return zlib.gunzipSync(buf);
  if (enc === 'br') return zlib.brotliDecompressSync(buf);
  if (enc === 'deflate') return zlib.inflateSync(buf);
  return buf;
}

function decodeHtmlBuffer(buf, contentTypeHeader) {
  const headerCharset = String(contentTypeHeader || '').match(/charset\s*=\s*["']?([a-z0-9._-]+)/i)?.[1]?.toLowerCase();
  let charset = headerCharset || '';
  if (!charset) {
    const headLatin = buf.subarray(0, 2048).toString('latin1');
    const metaCharset =
      headLatin.match(/<meta\b[^>]*charset\s*=\s*["']?([a-z0-9._-]+)/i)?.[1]?.toLowerCase() || '';
    charset = metaCharset;
  }
  if (charset === 'windows-1251' || charset === 'cp1251') {
    return new TextDecoder('windows-1251', { fatal: false }).decode(buf);
  }
  return buf.toString('utf8');
}

function requestPinned(url, { timeoutMs = 12000, target }) {
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const req = transport.request(
      url,
      {
        method: 'GET',
        headers: {
          'User-Agent': 'mcp-storefront-compliance/1.0 (+https://eaafixpack.com/)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Encoding': 'gzip, br, deflate',
        },
        family: target.family,
        agent: false,
        timeout: timeoutMs,
        lookup: (_name, _opts, done) => done(null, target.address, target.family),
      },
      (res) => {
        const ttfbMs = Date.now() - start;
        const chunks = [];
        let totalBytes = 0;
        let exceeded = false;

        res.on('data', (chunk) => {
          totalBytes += chunk.byteLength;
          if (totalBytes > MAX_HTML_BYTES) {
            exceeded = true;
            req.destroy(new Error('Response exceeds the 2 MiB safety limit'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          if (exceeded) return;
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: Buffer.concat(chunks, totalBytes),
            ttfbMs,
          });
        });
        res.on('error', reject);
      }
    );
    req.on('timeout', () => req.destroy(new Error(`Request timed out after ${timeoutMs} ms`)));
    req.on('error', reject);
    req.end();
  });
}

export async function fetchPublicHtml(rawUrl, options = {}) {
  const allowPrivate = Boolean(options.allowPrivate);
  const timeoutMs = Number(options.timeoutMs) > 0 ? Math.min(30000, Number(options.timeoutMs)) : 12000;
  const resolveHost = options.resolveHost || lookup;

  let currentUrl = parsePublicUrl(rawUrl, undefined, allowPrivate);
  let redirects = 0;

  while (redirects <= MAX_REDIRECTS) {
    const target = await resolveTarget(currentUrl, resolveHost, allowPrivate);
    const res = await requestPinned(currentUrl, { timeoutMs, target });

    if ([301, 302, 303, 307, 308].includes(res.status) && res.headers.location) {
      redirects++;
      if (redirects > MAX_REDIRECTS) throw new Error('Too many redirects');
      currentUrl = parsePublicUrl(res.headers.location, currentUrl, allowPrivate);
      continue;
    }

    if (res.status >= 400) {
      throw new Error(`HTTP ${res.status} while fetching ${currentUrl.toString()}`);
    }
    const contentType = String(res.headers['content-type'] || '');
    if (contentType && !/^\s*(?:text\/html|application\/xhtml\+xml)\b/i.test(contentType)) {
      throw new Error(`Expected HTML Content-Type, received "${contentType}"`);
    }

    const decoded = decompressBuffer(res.body, res.headers['content-encoding']);
    if (decoded.byteLength > MAX_HTML_BYTES) {
      throw new Error('Decompressed HTML exceeds the 2 MiB limit');
    }

    return {
      url: currentUrl.toString(),
      status: res.status,
      ttfbMs: res.ttfbMs,
      htmlBytes: decoded.byteLength,
      html: decodeHtmlBuffer(decoded, contentType),
    };
  }

  throw new Error('Redirect limit reached');
}
