import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { LAVA_LINKS, STOREFRONT_URLS } from './paywall.mjs';

const PKG_VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version || '1.2.0';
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

  const out = JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: whiteLabel && options.brandName ? String(options.brandName) : 'mcp-storefront-compliance',
              version: PKG_VERSION,
              informationUri: whiteLabel ? 'https://www.w3.org/TR/WCAG22/' : 'https://eaafixpack.com/',
              rules,
            },
          },
          results,
        },
      ],
    },
    null,
    2
  );
  return whiteLabel ? redactVendor(out) : out;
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

  const ctaSection = (whiteLabel || licensed)
    ? ''
    : `<section class="pro-cta no-print">
        <h2>Unlock Pro Multi-Domain Batch, Full Locators &amp; White-Label Exports</h2>
        <p>Activate 1 signed offline <code>EFP1</code> key (<code>EAA_LICENSE_KEY</code>) across MCP, CLI, n8n, VS Code &amp; Chrome/Firefox (100% credit within 14 days, zero auto-renew):</p>
        <p>
          <a class="btn primary" href="${escHtml(LAVA_LINKS.proKey29)}" target="_blank" rel="noopener noreferrer">Pro Key — €29 (EFP1 · 100% credit)</a>
          <a class="btn" href="${escHtml(STOREFRONT_URLS.proAnnual99)}" target="_blank" rel="noopener noreferrer">Pro Annual — €99/yr (EFP1)</a>
          <a class="btn" href="${escHtml(LAVA_LINKS.eaaCore290)}" target="_blank" rel="noopener noreferrer">Agency / Core + EFP1 Key (€290)</a>
          <a class="btn" href="${escHtml(LAVA_LINKS.agencyWhiteLabel590)}" target="_blank" rel="noopener noreferrer">Agency White-Label + CI (€590)</a>
          <a class="btn" href="${escHtml(STOREFRONT_URLS.agencyWhiteLabel)}" target="_blank" rel="noopener noreferrer">Agency Partner Portal</a>
          <a class="btn" href="https://eaafixpack.com/#request" target="_blank" rel="noopener noreferrer">EU/UK/US SEPA/ACH Invoice (EasyStaff)</a>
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
    ${ctaSection}
    ${footer}
  </main>
  <script>${REPORT_JS}</script>
</body>
</html>`;
  return whiteLabel ? redactVendor(htmlOut) : htmlOut;
}
