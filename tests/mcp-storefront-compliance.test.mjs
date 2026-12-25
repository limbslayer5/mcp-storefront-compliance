import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { assertSafeUrl, isPrivateIp } from '../src/network.mjs';
import {
  analyzeWcagEaa,
  analyzeGdprConsent,
  analyzeCwvAiSeo,
  analyzeRkn152Fz,
} from '../src/analyzers.mjs';
import { McpStorefrontServer } from '../src/server.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BIN = join(ROOT, 'bin', 'mcp-storefront-compliance.mjs');
const FORBIDDEN_HANDLE_RE = new RegExp(['limbs', 'layer5'].join(''), 'i');

test('SSRF protection blocks loopback, private IPv4/IPv6, metadata IPs, and DNS rebinding', async () => {
  for (const ip of ['127.0.0.1', '10.0.0.1', '172.16.0.1', '192.168.0.1', '169.254.169.254', '::1', 'fe80::1', '::ffff:127.0.0.1']) {
    assert.equal(isPrivateIp(ip), true, `Expected ${ip} to be private`);
  }
  assert.equal(isPrivateIp('93.184.216.34'), false);

  for (const url of [
    'http://127.0.0.1/',
    'http://localhost:3000/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'file:///etc/passwd',
    'https://user:pass@example.com/',
  ]) {
    await assert.rejects(() => assertSafeUrl(url));
  }

  await assert.rejects(() =>
    assertSafeUrl('https://rebind.example.com/', {
      resolveHost: async () => [{ address: '192.168.1.5', family: 4 }],
    })
  );
});

test('all 4 analyzers detect critical issues with exact locators and include Lava.top upgrade metadata', () => {
  const messyHtml = `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, user-scalable=no">
  <meta name="robots" content="noindex,nofollow">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
  <script src="/blocking.js"></script>
  <script src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>
  <script src="https://www.google.com/recaptcha/api.js"></script>
  <style>
    @font-face { font-family: Brand; src: url('/brand.woff2'); }
    a:focus { outline: none; }
  </style>
</head>
<body>
  <img id="hero-img" src="/hero.jpg" loading="lazy">
  <button id="buy-btn"><svg></svg></button>
  <form id="lead-form" action="https://formspree.io/f/xyz">
    <input type="email" name="email">
  </form>
  <div id="ai-chatbot"></div>
</body>
</html>`;

  const wcag = analyzeWcagEaa(messyHtml, { target: 'https://demo.example/' });
  const wcagIds = new Set(wcag.issues.map((i) => i.ruleId));
  for (const id of ['wcag-html-lang', 'wcag-document-title', 'wcag-viewport-zoom', 'wcag-img-alt', 'wcag-button-name', 'wcag-form-label', 'wcag-focus-outline']) {
    assert.ok(wcagIds.has(id), `Missing WCAG rule ${id}`);
  }
  assert.ok(wcag.issues.every((i) => typeof i.locator === 'string' && i.locator.length > 0 && !('patch' in i) && !('fix' in i)));
  assert.ok(wcag.upgrade.directCheckoutLavaTop.impulse1PageFixPackEur29.includes('91680051'));
  assert.ok(wcag.upgrade.directCheckoutLavaTop.coreEaaFixPackEur290.includes('lava.top'));
  assert.ok(wcag.upgrade.directCheckoutLavaTop.agencyWhiteLabelPackEur590.includes('lava.top'));
  assert.ok(wcag.upgrade.browserExtensionsFiveLang.chromeAccessibilityAudit.includes('cpdkojcafnmibliebhbfcjlcaolegonm'));
  assert.ok(wcag.upgrade.browserExtensionsFiveLang.chromeGdprCookieAuditor.includes('dcceoelnehhgnpponbojimgfcclgadpk'));
  assert.ok(wcag.upgrade.browserExtensionsFiveLang.firefoxAccessibilityAudit.includes('addons.mozilla.org'));

  const gdpr = analyzeGdprConsent(messyHtml, { target: 'https://demo.example/' });
  const gdprIds = new Set(gdpr.issues.map((i) => i.ruleId));
  for (const id of ['gdpr-google-fonts', 'gdpr-tracker-before-consent', 'gdpr-consent-mode-v2-missing', 'eu-ai-act-chatbot-disclosure']) {
    assert.ok(gdprIds.has(id), `Missing GDPR rule ${id}`);
  }
  assert.equal(gdpr.upgrade.recommendedFixPack.priceEur, 490);

  const cwv = analyzeCwvAiSeo(messyHtml, { target: 'https://demo.example/', ttfbMs: 1120 });
  const cwvIds = new Set(cwv.issues.map((i) => i.ruleId));
  for (const id of ['cwv-render-blocking-script', 'cwv-img-missing-dimensions', 'cwv-hero-img-lazy', 'cwv-slow-ttfb', 'seo-robots-noindex', 'ai-seo-jsonld-missing']) {
    assert.ok(cwvIds.has(id), `Missing CWV/SEO rule ${id}`);
  }
  assert.equal(cwv.upgrade.recommendedFixPack.priceEur, 490);

  const rkn = analyzeRkn152Fz(messyHtml, { target: 'https://demo.example/' });
  const rknIds = new Set(rkn.issues.map((i) => i.ruleId));
  for (const id of ['rkn-foreign-gtm', 'rkn-foreign-fonts', 'rkn-foreign-captcha', 'rkn-foreign-form-handler', 'rkn-missing-privacy-policy', 'rkn-form-missing-consent']) {
    assert.ok(rknIds.has(id), `Missing 152-FZ rule ${id}`);
  }
  assert.doesNotMatch(JSON.stringify(rkn), /[А-Яа-яЁё]/, '152-FZ MCP JSON output must have 0 Cyrillic');
});

test('paywall boundary enforces single URL per call and rejects multi-URL inputs', async () => {
  const server = new McpStorefrontServer();
  const multiSpace = await server.executeTool('audit_wcag_eaa', {
    url: 'https://a.example/ https://b.example/',
  });
  assert.equal(multiSpace.isError, true);
  assert.match(multiSpace.content[0].text, /1 URL per call/);

  const batchArg = await server.executeTool('audit_gdpr_consent', {
    urls: ['https://a.example/', 'https://b.example/'],
  });
  assert.equal(batchArg.isError, true);
  assert.match(batchArg.content[0].text, /eaafixpack\.com/);

  // Reject DIY White-Label / VPAT / PDF / Patch export arguments in free MCP tier
  for (const extra of [{ whiteLabel: true }, { generateVpat: true }, { exportPdf: true }, { generatePatch: true }, { sitemap: 'https://a.example/sitemap.xml' }]) {
    const blocked = await server.executeTool('audit_wcag_eaa', { html: '<img src="/a.png">', ...extra });
    assert.equal(blocked.isError, true);
    assert.match(blocked.content[0].text, /eaafixpack\.com/);
  }

  // Deduplicates repeated instances of the same rule to 1 representative locator in free preview
  const multiImg = analyzeWcagEaa('<html lang="en"><head><title>T</title></head><body><main><img src="/1.png"><img src="/2.png"><img src="/3.png"></main></body></html>');
  assert.equal(multiImg.diagnosticScope, 'single_url_static_preview');
  assert.match(multiImg.legalNotice, /not a legal VPAT/i);
  assert.equal(multiImg.issues.filter((i) => i.ruleId === 'wcag-img-alt').length, 1);
  assert.ok(multiImg.omittedDuplicateInstances >= 2);
  assert.ok(Array.isArray(multiImg.upgrade.notIncludedInFreeTier) && multiImg.upgrade.notIncludedInFreeTier.length >= 3);
});

test('server fetches gzipped live HTML via local test server and audits cleanly', async () => {
  const httpServer = http.createServer((_req, res) => {
    const html = '<!doctype html><html lang="en"><head><title>Clean Store</title><meta name="description" content="Fast accessible storefront for automated tests."><link rel="canonical" href="https://clean.example/"><meta property="og:title" content="Clean Store"><meta property="og:image" content="https://clean.example/og.png"><script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Clean"}</script></head><body><a href="#main">Skip to main content</a><main><h1>Clean Store</h1><img src="/hero.jpg" alt="Hero" width="800" height="450"></main><footer><a href="/accessibility">Accessibility Statement</a><a href="/privacy">Privacy Policy</a><p>This site uses cookies.</p></footer></body></html>';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip' });
    res.end(zlib.gzipSync(Buffer.from(html, 'utf8')));
  });
  await new Promise((r) => httpServer.listen(0, '127.0.0.1', r));
  const port = httpServer.address().port;

  try {
    const server = new McpStorefrontServer({ allowPrivate: true });
    const res = await server.executeTool('audit_wcag_eaa', { url: `http://127.0.0.1:${port}/` });
    assert.equal(res.isError, false);
    assert.equal(res.structuredContent.passed, true);
    assert.equal(res.structuredContent.score, 100);
    assert.equal(res.structuredContent.httpStatus, 200);
  } finally {
    await new Promise((r) => httpServer.close(r));
  }
});

test('MCP JSON-RPC 2.0 stdio transport works end-to-end (newline & Content-Length framing)', async () => {
  const child = spawn(process.execPath, [BIN], { stdio: ['pipe', 'pipe', 'pipe'] });
  const received = [];
  let rawOut = '';

  const nextResponse = () =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for MCP response. Raw: ${rawOut}`)), 5000);
      const check = () => {
        if (received.length > 0) {
          clearTimeout(timer);
          resolve(received.shift());
          return;
        }
        setTimeout(check, 15);
      };
      check();
    });

  child.stdout.on('data', (chunk) => {
    rawOut += chunk.toString('utf8');
    while (true) {
      if (rawOut.startsWith('Content-Length:')) {
        const sep = rawOut.indexOf('\r\n\r\n');
        if (sep === -1) break;
        const len = Number(rawOut.slice(0, sep).match(/Content-Length:\s*(\d+)/i)[1]);
        if (Buffer.byteLength(rawOut.slice(sep + 4), 'utf8') < len) break;
        const body = rawOut.slice(sep + 4, sep + 4 + len);
        rawOut = rawOut.slice(sep + 4 + len);
        received.push(JSON.parse(body));
      } else {
        const nl = rawOut.indexOf('\n');
        if (nl === -1) break;
        const line = rawOut.slice(0, nl).trim();
        rawOut = rawOut.slice(nl + 1);
        if (line) received.push(JSON.parse(line));
      }
    }
  });

  try {
    // 1. initialize
    child.stdin.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } },
      }) + '\n'
    );
    const initRes = await nextResponse();
    assert.equal(initRes.id, 1);
    assert.equal(initRes.result.protocolVersion, '2025-03-26');
    assert.equal(initRes.result.serverInfo.name, 'mcp-storefront-compliance');

    // 2. notifications/initialized (no response expected) + ping
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'ping' }) + '\n');
    const pingRes = await nextResponse();
    assert.equal(pingRes.id, 2);
    assert.deepEqual(pingRes.result, {});

    // 3. tools/list
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/list' }) + '\n');
    const listRes = await nextResponse();
    assert.equal(listRes.id, 3);
    assert.deepEqual(
      listRes.result.tools.map((t) => t.name),
      ['audit_wcag_eaa', 'audit_gdpr_consent', 'audit_cwv_ai_seo', 'audit_rkn_152fz']
    );

    // 4. tools/call on audit_gdpr_consent
    child.stdin.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'audit_gdpr_consent',
          arguments: { html: '<head><link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet"></head>' },
        },
      }) + '\n'
    );
    const callRes = await nextResponse();
    assert.equal(callRes.id, 4);
    assert.equal(callRes.result.isError, false);
    assert.equal(callRes.result.structuredContent.issues[0].ruleId, 'gdpr-google-fonts');

    // 5. Content-Length framed unknown method -> -32601
    const unknownReq = JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'unknown/method' });
    child.stdin.write(`Content-Length: ${Buffer.byteLength(unknownReq, 'utf8')}\r\n\r\n${unknownReq}`);
    const errRes = await nextResponse();
    assert.equal(errRes.id, 5);
    assert.equal(errRes.error.code, -32601);
  } finally {
    child.stdin.end();
    child.kill();
  }
});

test('all published mcp-storefront-compliance files have 0 external deps, 0 Cyrillic, 0 internal handle, 0 voice/calls', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'mcp-storefront-compliance');
  assert.equal(pkg.license, 'MIT');
  assert.equal(Object.keys(pkg.dependencies || {}).length, 0);

  for (const rel of [
    'package.json',
    'LICENSE',
    'README.md',
    'bin/mcp-storefront-compliance.mjs',
    'src/network.mjs',
    'src/paywall.mjs',
    'src/analyzers.mjs',
    'src/server.mjs',
  ]) {
    const text = await readFile(join(ROOT, rel), 'utf8');
    assert.doesNotMatch(text, /[А-Яа-яЁё]/, `Cyrillic found in ${rel}`);
    assert.doesNotMatch(text, FORBIDDEN_HANDLE_RE, `Internal handle found in ${rel}`);
    assert.doesNotMatch(text, /\b(?:Zoom|Meet|Skype)\b/, `Voice/video app ref found in ${rel}`);
    assert.doesNotMatch(text, /\b(?:phone|video)\s+calls?\b/i, `Voice/call ref found in ${rel}`);
  }
});
