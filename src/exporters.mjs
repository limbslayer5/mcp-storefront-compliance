import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { LAVA_LINKS, STOREFRONT_URLS, buildProUpsellSummary } from './paywall.mjs';

const PKG_VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version || '1.3.0';
const VENDOR_HANDLE_RE = new RegExp(['limbs', 'layer5'].join(''), 'gi');

function redactVendor(text) {
  return String(text ?? '').replace(VENDOR_HANDLE_RE, '[redacted]');
}

const SARIF_LEVEL = {
  critical: 'error',
  serious: 'error',
  moderate: 'warning',
  minor: 'note',
};

function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sha256Csp(source) {
  return `'sha256-${createHash('sha256').update(source, 'utf8').digest('base64')}'`;
}

function normalizeArtifactUri(target) {
  const raw = String(target || 'inline-html').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      return `${u.origin}${u.pathname}`.replace(/%(?![\da-f]{2})/gi, '%25');
    } catch {
      return 'inline-html';
    }
  }
  return raw.replaceAll('\\', '/').split('/').map(encodeURIComponent).join('/');
}

const REPORT_CSS = `
:root{--ink:#0f172a;--muted:#475569;--line:#e2e8f0;--bg:#f8fafc;--card:#ffffff;--accent:#2563eb;--crit:#b91c1c;--ser:#b45309;--mod:#0369a1;--ok:#047857}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ink);background:var(--bg);line-height:1.5}
.wrap{max-width:1060px;margin:0 auto;padding:24px 20px 48px}
.toolbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:var(--ink);color:#fff;padding:12px 18px;border-radius:10px;margin-bottom:18px}
.toolbar button{background:var(--accent);color:#fff;border:0;padding:8px 14px;border-radius:6px;font-weight:600;cursor:pointer}
.toolbar button.sec{background:#334155}
header,.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:18px}
header h1{margin:4px 0 6px;font-size:1.55rem}
.eyebrow{text-transform:uppercase;font-size:.75rem;letter-spacing:.08em;color:var(--accent);font-weight:700;margin:0}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:14px}
.kpi{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:12px}
.kpi strong{display:block;font-size:1.4rem;line-height:1.15}
.dx-start-here{background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:18px 20px;margin-bottom:18px}
.dx-start-here h2{margin:0 0 8px;font-size:1.05rem}
.dx-start-here ol{margin:0;padding-left:20px}
pre{background:#0f172a;color:#e2e8f0;padding:12px 14px;border-radius:8px;overflow-x:auto;font-size:.84rem;margin:8px 0 0}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);font-size:.86rem;margin-top:10px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{background:#f1f5f9;font-weight:700}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.72rem;font-weight:700}
.sev-critical{background:#fee2e2;color:var(--crit)}
.sev-serious{background:#fef3c7;color:var(--ser)}
.sev-moderate{background:#e0f2fe;color:var(--mod)}
.sev-minor{background:#f1f5f9;color:#334155}
.muted{color:var(--muted);font-size:.82rem}
.clean{background:#ecfdf5;border:1px solid #6ee7b7;border-radius:12px;padding:20px}
.exposure-box{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;border-radius:10px;padding:12px 16px;margin-bottom:18px;font-size:.86rem}
.pro-cta{background:#0f172a;color:#f8fafc;border-radius:12px;padding:22px;margin-top:22px}
.pro-cta .muted{color:#cbd5e1}
.btn{display:inline-block;padding:8px 14px;border-radius:7px;text-decoration:none;background:#334155;color:#fff;font-weight:600;margin:6px 8px 0 0;font-size:.86rem}
.btn.primary{background:var(--accent)}
footer{margin-top:24px;padding-top:14px;border-top:1px solid var(--line);color:var(--muted);font-size:.82rem}
@media print{@page{size:A4;margin:14mm}body{background:#fff}.no-print,.toolbar{display:none!important}.wrap{padding:0;max-width:none}header,table,.dx-start-here,.card{break-inside:avoid}}
`.trim();

const REPORT_JS = `
document.querySelectorAll('[data-print-report]').forEach(function(btn){
  btn.addEventListener('click',function(){window.print();});
});
document.querySelectorAll('[data-copy-target]').forEach(function(btn){
  btn.addEventListener('click',function(){
    var id=btn.getAttribute('data-copy-target');
    var el=id?document.getElementById(id):null;
    if(!el)return;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(el.textContent||'').then(function(){btn.textContent='Copied';}).catch(function(){});
    }
  });
});
`.trim();

export function formatMcpSarif(reports, options = {}) {
  const list = Array.isArray(reports) ? reports : [reports];
  const whiteLabel = Boolean(options.whiteLabel);
  const rulesMap = new Map();
  const rules = [];
  const results = [];

  for (const rep of list) {
    const uri = normalizeArtifactUri(rep.target);
    for (const issue of rep.issues || []) {
      if (!rulesMap.has(issue.ruleId)) {
        rulesMap.set(issue.ruleId, rules.length);
        rules.push({
          id: issue.ruleId,
          shortDescription: { text: issue.message },
          fullDescription: { text: `${issue.standard || 'Compliance'}: ${issue.message}` },
          help: { text: `Inspect ${issue.locator || 'target'} and verify against ${issue.standard || 'applicable standard'}.` },
          helpUri: whiteLabel ? 'https://www.w3.org/TR/WCAG22/' : 'https://eaafixpack.com/',
          defaultConfiguration: { level: SARIF_LEVEL[issue.severity] || 'warning' },
          properties: { severity: issue.severity, standard: issue.standard || '' },
        });
      }
      results.push({
        ruleId: issue.ruleId,
        ruleIndex: rulesMap.get(issue.ruleId),
        level: SARIF_LEVEL[issue.severity] || 'warning',
        message: { text: `${issue.message} (${issue.locator || 'document'})` },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri },
              region: { startLine: Math.max(1, Number(issue.line) || 1) },
            },
          },
        ],
        properties: { severity: issue.severity, locator: issue.locator || '' },
      });
    }
  }

  const runObj = {
    tool: {
      driver: {
        name: whiteLabel && options.brandName ? String(options.brandName) : 'mcp-storefront-compliance',
        version: PKG_VERSION,
        informationUri: whiteLabel ? 'https://www.w3.org/TR/WCAG22/' : 'https://eaafixpack.com/',
        rules,
      },
    },
    results,
  };
  if (options.licenseInfo && options.licenseInfo.valid) {
    runObj.properties = {
      licenseTier: options.licenseInfo.tier,
      seatsAllowed: options.licenseInfo.seats,
      enterpriseAuditTrail: Boolean(options.licenseInfo.capabilities?.enterpriseAuditTrail),
    };
  }

  const out = JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [runObj],
    },
    null,
    2
  );
  return whiteLabel ? redactVendor(out) : out;
}

function sanitizePdfAscii(text) {
  return String(text ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20AC/g, 'EUR ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pdfEsc(text) {
  return sanitizePdfAscii(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapPdfLine(text, maxChars = 84) {
  const clean = sanitizePdfAscii(text);
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function formatMcpPdfBuffer(reports, options = {}) {
  const list = Array.isArray(reports) ? reports : [reports];
  const licensed = Boolean(options.licensed);
  const whiteLabel = Boolean(options.whiteLabel && licensed);
  const brandName = whiteLabel
    ? (sanitizePdfAscii(options.brandName || '') || 'Digital Compliance Practice')
    : (licensed ? 'Storefront Compliance MCP (Pro EFP1 Licensed)' : 'Storefront Compliance MCP (Community Preview)');
  const agencyContact = whiteLabel ? sanitizePdfAscii(options.agencyContact || '') : '';
  const dateStr = new Date().toISOString().slice(0, 10);

  const totals = { targets: list.length, total: 0, critical: 0, serious: 0, moderate: 0, minor: 0, scoreSum: 0 };
  for (const rep of list) {
    totals.total += rep.totalIssues || 0;
    totals.critical += rep.counts?.critical || 0;
    totals.serious += rep.counts?.serious || 0;
    totals.moderate += rep.counts?.moderate || 0;
    totals.minor += rep.counts?.minor || 0;
    totals.scoreSum += typeof rep.score === 'number' ? rep.score : 100;
  }
  const avgScore = list.length ? Math.round(totals.scoreSum / list.length) : 0;
  const grade = list.length ? (avgScore >= 90 ? 'A' : avgScore >= 75 ? 'B' : avgScore >= 60 ? 'C' : avgScore >= 40 ? 'D' : 'F') : 'N/A';

  const pagesOps = [];
  let ops = [];
  let y = 780;
  const startNewPage = () => {
    if (ops.length) pagesOps.push(ops.join('\n'));
    ops = [];
    y = 790;
  };
  const ensureSpace = (needed) => {
    if (y - needed < 56) startNewPage();
  };
  const drawText = (text, x, size, font = 'F1', rgb = '0.06 0.09 0.16') => {
    const cleaned = whiteLabel ? redactVendor(sanitizePdfAscii(text)) : sanitizePdfAscii(text);
    ops.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x} ${y} Tm (${pdfEsc(cleaned)}) Tj ET`);
  };

  ops.push('0.06 0.09 0.16 rg 36 742 523 70 re f');
  y = 788;
  drawText(`${brandName} - Storefront Compliance Report`, 48, 13, 'F2', '1 1 1');
  y = 768;
  drawText(`Date: ${dateStr} | Targets: ${totals.targets} | Average Score: ${avgScore}/100 (Grade ${grade})`, 48, 10, 'F1', '0.80 0.85 0.92');
  y = 753;
  drawText(`Findings: ${totals.total} (${totals.critical} critical, ${totals.serious} serious, ${totals.moderate} moderate, ${totals.minor} minor)`, 48, 9.5, 'F2', '0.38 0.65 0.98');

  y = 718;
  for (const rep of list) {
    ensureSpace(28);
    drawText(`Target: ${rep.target} - Score ${rep.score}/100 (Grade ${rep.grade}, ${rep.totalIssues} finding(s))`, 40, 10, 'F2', '0.06 0.18 0.36');
    y -= 14;
    if (!rep.issues || !rep.issues.length) {
      drawText('PASS: Zero static compliance issues detected.', 48, 9, 'F1', '0.02 0.47 0.34');
      y -= 14;
      continue;
    }
    for (const item of rep.issues) {
      const lines = wrapPdfLine(`[${String(item.severity).toUpperCase()}] ${item.ruleId} (L${item.line}): ${item.message} | ${item.locator || ''}`, 86);
      ensureSpace(lines.length * 12 + 6);
      for (const ln of lines) {
        drawText(ln, 48, 8.5, 'F1', '0.10 0.14 0.22');
        y -= 11.5;
      }
      y -= 4;
    }
  }

  ensureSpace(34);
  y -= 8;
  ops.push(`0.85 0.88 0.92 RG 0.5 w 36 ${y + 12} m 559 ${y + 12} l S`);
  drawText(
    whiteLabel
      ? `Prepared by ${brandName}${agencyContact ? ' | ' + agencyContact : ''} | ${dateStr}`
      : `${brandName} | ${dateStr}`,
    40,
    8.5,
    'F1',
    '0.35 0.40 0.48'
  );
  if (ops.length) pagesOps.push(ops.join('\n'));

  const objects = [];
  const addObj = (body) => { objects.push(body); return objects.length; };
  const catalogId = addObj('');
  const pagesId = addObj('');
  const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const pageIds = [];
  for (const content of pagesOps) {
    const streamBuf = Buffer.from(content, 'latin1');
    const contentId = addObj(`<< /Length ${streamBuf.length} >>\nstream\n${content}\nendstream`);
    pageIds.push(addObj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`));
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks = [Buffer.from('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n', 'binary')];
  const offsets = [0];
  let byteOffset = chunks[0].length;
  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const buf = Buffer.from(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`, 'latin1');
    chunks.push(buf);
    byteOffset += buf.length;
  }
  const xrefStart = byteOffset;
  const xrefLines = ['xref', `0 ${objects.length + 1}`, '0000000000 65535 f '];
  for (let i = 1; i <= objects.length; i++) xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n `);
  chunks.push(Buffer.from(`${xrefLines.join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`, 'latin1'));
  return Buffer.concat(chunks);
}

export function formatMcpHtml(reports, options = {}) {
  const list = Array.isArray(reports) ? reports : [reports];
  const licensed = Boolean(options.licensed);
  const whiteLabel = Boolean(options.whiteLabel && licensed);
  const brandName = whiteLabel
    ? (String(options.brandName || '').trim() || 'Digital Compliance Practice')
    : (licensed ? 'Storefront Compliance MCP (Pro EFP1 Licensed)' : 'Storefront Compliance MCP (Community Preview)');
  const agencyContact = whiteLabel ? String(options.agencyContact || '').trim() : '';
  const dateStr = new Date().toISOString().slice(0, 10);

  const totals = { targets: list.length, total: 0, critical: 0, serious: 0, moderate: 0, minor: 0, scoreSum: 0 };
  for (const rep of list) {
    totals.total += rep.totalIssues || 0;
    totals.critical += rep.counts?.critical || 0;
    totals.serious += rep.counts?.serious || 0;
    totals.moderate += rep.counts?.moderate || 0;
    totals.minor += rep.counts?.minor || 0;
    totals.scoreSum += typeof rep.score === 'number' ? rep.score : 100;
  }
  const avgScore = list.length ? Math.round(totals.scoreSum / list.length) : 0;
  const grade = list.length
    ? (avgScore >= 90 ? 'A' : avgScore >= 75 ? 'B' : avgScore >= 60 ? 'C' : avgScore >= 40 ? 'D' : 'F')
    : 'N/A';

  const summaryText = [
    `Storefront Compliance Audit (${dateStr}) — Targets: ${totals.targets}`,
    `Average Score: ${avgScore}/100 (Grade ${grade}) | Total Findings: ${totals.total}`,
    `Severity: ${totals.critical} critical, ${totals.serious} serious, ${totals.moderate} moderate, ${totals.minor} minor`,
    ...list.map((r) => `- ${r.target}: ${r.score}/100 (${r.grade}), ${r.totalIssues} finding(s)`),
  ].join('\n');

  const sections = !list.length
    ? '<section class="card"><h2>No targets were audited</h2><p>Provide at least one public HTTP(S) URL or HTML document to run a compliance audit.</p></section>'
    : list.map((rep) => {
    if (!rep.issues || !rep.issues.length) {
      return `<section class="clean"><h2>${escHtml(rep.target)} — Verified Clean (0 Static Issues)</h2><p>Score ${escHtml(rep.score)}/100 (Grade ${escHtml(rep.grade)}). No static compliance issues detected.</p></section>`;
    }
    const rows = rep.issues.map((item) => `
      <tr>
        <td><span class="badge sev-${escHtml(item.severity)}">${escHtml(String(item.severity).toUpperCase())}</span></td>
        <td><code>L${escHtml(item.line)}</code></td>
        <td><strong>${escHtml(item.ruleId)}</strong><br><span class="muted">${escHtml(item.standard)}</span></td>
        <td>${escHtml(item.message)}<br><code>${escHtml(item.locator)}</code></td>
      </tr>`).join('');
    return `<section class="card">
      <h2>${escHtml(rep.target)} — Score ${escHtml(rep.score)}/100 (Grade ${escHtml(rep.grade)})</h2>
      <table>
        <thead><tr><th>Severity</th><th>Line</th><th>Rule &amp; Standard</th><th>Issue &amp; Locator</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }).join('\n');

  const exposureSection = (!whiteLabel && totals.total > 0)
    ? `<div class="exposure-box"><strong>Statutory &amp; Revenue Exposure:</strong> EAA Directive (EU) 2019/882 up to €100,000 per non-compliant storefront · GDPR Art. 83(5) up to €20M / 4% global turnover · EU AI Act Art. 50 up to €15M / 3% turnover · Slow CWV scripts cost 7–15% checkout conversion.</div>`
    : '';

  const allIssues = list.flatMap((rep) => rep.issues || []);
  const upsell = (!whiteLabel && !licensed)
    ? buildProUpsellSummary('wcag_eaa', { counts: totals, totalIssues: totals.total, issues: allIssues })
    : null;
  const teaserBox = (upsell && upsell.teaserPatchPreview)
    ? `<section class="card no-print"><strong>Teaser Patch Preview (${escHtml(upsell.teaserPatchPreview.ruleId)}) — ${escHtml(upsell.readyAutoFixPatches)} Ready Auto-Fix Patch(es) Unlocked with Pro</strong><pre>Current: ${escHtml(upsell.teaserPatchPreview.current)}\nPatched: ${escHtml(upsell.teaserPatchPreview.patched)}</pre><p class="muted">${escHtml(upsell.lockedAutoFixPatches)} additional patch(es) unlocked with a signed offline EFP1 Pro key.</p></section>`
    : '';

  const ctaSection = (whiteLabel || licensed)
    ? ''
    : `<section class="pro-cta no-print">
        <h2>Unlock Pro Multi-Domain Batch, Full Locators &amp; White-Label Exports</h2>
        <p>Activate 1 signed offline <code>EFP1</code> key (<code>EAA_LICENSE_KEY</code>) across MCP, CLI, n8n, VS Code &amp; Chrome/Firefox (100% credit within 14 days, zero auto-renew):</p>
        <p>
          <a class="btn primary" href="${escHtml(upsell.checkoutUrls.proKey29)}" target="_blank" rel="noopener noreferrer">Solo Pro Key — €29 (EFP1 · 1 Seat)</a>
          <a class="btn" href="${escHtml(LAVA_LINKS.proKey29)}" target="_blank" rel="noopener noreferrer">Direct Card (€29 · Lava.top)</a>
          <a class="btn" href="${escHtml(upsell.checkoutUrls.teamAnnual99)}" target="_blank" rel="noopener noreferrer">Team Pro Annual — €99/yr (5 Seats)</a>
          <a class="btn" href="${escHtml(upsell.checkoutUrls.agency290Invoice)}" target="_blank" rel="noopener noreferrer">Agency / Core + B2B Invoice (€290 · 15 Seats)</a>
          <a class="btn" href="${escHtml(upsell.checkoutUrls.enterprise590)}" target="_blank" rel="noopener noreferrer">Enterprise White-Label + CI (€590 · 50 Seats)</a>
          <a class="btn" href="${escHtml(STOREFRONT_URLS.agencyWhiteLabel)}" target="_blank" rel="noopener noreferrer">Agency Partner Portal</a>
        </p>
        <p class="muted">100% async by email (alexey@eaafixpack.com) · Visa / Mastercard / Apple Pay via Lava.top or EasyStaff B2B VAT invoice · Zero auto-renew.</p>
      </section>`;

  const footer = whiteLabel
    ? `<footer>Prepared by ${escHtml(brandName)}${agencyContact ? ` · ${escHtml(agencyContact)}` : ''} · ${escHtml(dateStr)}</footer>`
    : (licensed
      ? `<footer>Generated by ${escHtml(brandName)} · ${escHtml(dateStr)}</footer>`
      : `<footer>Generated by ${escHtml(brandName)} · Static diagnostic preview, not a legal VPAT/Annex V certificate · ${escHtml(dateStr)}</footer>`);

  const csp = `default-src 'none'; style-src ${sha256Csp(REPORT_CSS)}; script-src ${sha256Csp(REPORT_JS)}; base-uri 'none'; form-action 'none'`;

  const htmlOut = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="referrer" content="no-referrer">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escHtml(brandName)} — Compliance Audit Report</title>
  <style>${REPORT_CSS}</style>
</head>
<body>
  <main class="wrap">
    <div class="toolbar no-print">
      <span><strong>${escHtml(brandName)}</strong> · ${whiteLabel ? 'Client Audit Report' : (licensed ? 'Pro Licensed Audit' : 'CI Diagnostic Preview')}</span>
      <div>
        <button type="button" data-print-report>Print / Save as PDF</button>
        <button type="button" class="sec" data-copy-target="exec-summary">Copy Summary</button>
      </div>
    </div>
    <header>
      <p class="eyebrow">${escHtml(brandName)}</p>
      <h1>Storefront Compliance Audit Report</h1>
      <p class="muted">Audited ${escHtml(dateStr)} · Targets: ${escHtml(totals.targets)} · Findings: ${escHtml(totals.total)} · Regulatory scope: EAA Directive (EU) 2019/882, GDPR Art. 83, EU AI Act Art. 50</p>
      <div class="kpis">
        <div class="kpi"><strong>${escHtml(avgScore)}/100 (${escHtml(grade)})</strong>Average Score</div>
        <div class="kpi"><strong>${escHtml(totals.critical)}</strong>Critical</div>
        <div class="kpi"><strong>${escHtml(totals.serious)}</strong>Serious</div>
        <div class="kpi"><strong>${escHtml(totals.moderate)}</strong>Moderate</div>
        <div class="kpi"><strong>${escHtml(totals.minor)}</strong>Minor</div>
      </div>
    </header>
    ${exposureSection}
    <section class="dx-start-here">
      <h2>START HERE — 3-Step Remediation Triage</h2>
      <ol>
        <li>Resolve all critical and serious blockers (${escHtml(totals.critical + totals.serious)}) across shared templates first.</li>
        <li>Verify computed color contrast, keyboard focus traps, and pre-consent network traffic in a live browser.</li>
        <li>Re-run the audit after deployment to confirm clean verification before shipping.</li>
      </ol>
    </section>
    <section class="card">
      <strong>Executive Summary (1-Click Copy)</strong>
      <pre id="exec-summary">${escHtml(summaryText)}</pre>
    </section>
    ${sections}
    ${teaserBox}
    ${ctaSection}
    ${footer}
  </main>
  <script>${REPORT_JS}</script>
</body>
</html>`;
  return whiteLabel ? redactVendor(htmlOut) : htmlOut;
}
