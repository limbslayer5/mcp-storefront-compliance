import { TOOL_SLUG, buildProCheckoutLinks } from './license.mjs';

export const LAVA_LINKS = Object.freeze({
  proKey29: 'https://app.lava.top/products/063416d3-6ac0-4e03-95a4-da4f549d7c0c?currency=EUR&language=en',
  eaaCore290: 'https://app.lava.top/products/a9f11b46-976e-4b81-9e6d-beeff7492faf?currency=EUR&language=en',
  gdprConsent490: 'https://app.lava.top/products/d770d8f3-6fc2-4deb-a34b-ef48827df582?currency=EUR&language=en',
  cwvAiSpeed490: 'https://app.lava.top/products/d737d399-8d9e-4034-8a2d-4de192fadc0b?currency=EUR&language=en',
  agencyWhiteLabel590: 'https://app.lava.top/products/3a2131be-9d62-4b68-8438-37de03adea63?currency=EUR&language=en',
});

export const BROWSER_EXTENSION_URLS = Object.freeze({
  chromeAccessibilityAudit: 'https://chromewebstore.google.com/detail/storefront-accessibility/cpdkojcafnmibliebhbfcjlcaolegonm',
  chromeGdprCookieAuditor: 'https://chromewebstore.google.com/detail/dcceoelnehhgnpponbojimgfcclgadpk',
  firefoxAccessibilityAudit: 'https://addons.mozilla.org/en-US/firefox/addon/storefront-accessibility-audit/',
});

export const STOREFRONT_URLS = Object.freeze({
  home: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro_key_29',
  solo29: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro_key_29',
  proAnnual99: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro-annual-99',
  agency290Invoice: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=agency_290&invoice=1#request',
  enterprise590Invoice: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=agency&invoice=1#request',
  gdpr: 'https://eaafixpack.com/gdpr/?source=npm&tool=mcp-storefront-compliance',
  aiSpeed: 'https://eaafixpack.com/ai-speed/?source=npm&tool=mcp-storefront-compliance',
  agencyWhiteLabel: 'https://eaafixpack.com/agency-whitelabel-eaa.html?source=npm&tool=mcp-storefront-compliance',
});

export const PRO_LADDER = Object.freeze([
  Object.freeze({
    id: 'pro_key_29',
    tier: 'solo',
    name: 'Pro Key (EFP1 · Offline Ed25519 License Key)',
    priceEur: 29,
    billing: 'one_time',
    creditNote: '100% credited toward Team Annual (€99/yr) or Agency (€290/€590) within 14 days',
    checkoutUrl: LAVA_LINKS.proKey29,
    storefrontUrl: STOREFRONT_URLS.solo29,
    unlocks: 'Up to 25-URL MCP batches, full duplicate locators, CI/CD SARIF 2.1.0 & White-Label HTML/PDF across CLI, MCP, n8n & VS Code',
  }),
  Object.freeze({
    id: 'pro_annual_99',
    tier: 'team',
    name: 'Team Pro Annual Pass (EFP1 · 5 Seats · 12 Months)',
    priceEur: 99,
    billing: 'annual',
    checkoutUrl: STOREFRONT_URLS.proAnnual99,
    unlocks: '5 team seats with full-year offline EFP1 key for CLI (100-page crawl), MCP (25 URLs), n8n (50 URLs) & VS Code White-Label exports',
  }),
  Object.freeze({
    id: 'agency_core_290',
    tier: 'agency',
    name: 'Agency / Core Pack + EFP1 License Key (15 Seats)',
    priceEur: 290,
    billing: 'one_time',
    checkoutUrl: LAVA_LINKS.eaaCore290,
    invoiceUrl: STOREFRONT_URLS.agency290Invoice,
    unlocks: '15-seat multi-client Agency EFP1 key + 48h 5-template code remediation & legal EAA Annex V package',
  }),
]);

// Curated static illustrative patch templates (never interpolates customer HTML, values, or secrets)
export const TEASER_PATCH_LIBRARY = Object.freeze({
  'wcag-html-lang': ['<html>', '<html lang="en">'],
  'wcag-document-title': ['<title></title>', '<title>Checkout | Storefront</title>'],
  'wcag-viewport-zoom': [
    '<meta name="viewport" content="width=device-width, user-scalable=no">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
  ],
  'wcag-img-alt': [
    '<img src="/hero.jpg">',
    '<img src="/hero.jpg" alt="Merino wool jacket in navy blue">',
  ],
  'wcag-button-name': [
    '<button type="button"><svg aria-hidden="true"></svg></button>',
    '<button type="button" aria-label="Open cart"><svg aria-hidden="true"></svg></button>',
  ],
  'wcag-link-name': [
    '<a href="/cart"><span class="icon-cart" aria-hidden="true"></span></a>',
    '<a href="/cart" aria-label="View shopping cart"><span class="icon-cart" aria-hidden="true"></span></a>',
  ],
  'wcag-form-label': [
    '<input type="email" name="email">',
    '<label for="checkout-email">Email</label><input id="checkout-email" type="email" name="email">',
  ],
  'wcag-clickable-non-semantic': [
    '<div onclick="openCart()">Cart</div>',
    '<button type="button">Cart</button>',
  ],
  'wcag-positive-tabindex': ['<button tabindex="3">Continue</button>', '<button>Continue</button>'],
  'wcag-focus-outline': [
    'a:focus { outline: none; }',
    'a:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }',
  ],
  'wcag-landmark-main': ['<div id="content">Products</div>', '<main id="content">Products</main>'],
  'wcag-skip-link': [
    '<header><nav>Menu</nav></header><main id="main">Shop</main>',
    '<a href="#main">Skip to main content</a><header><nav>Menu</nav></header><main id="main">Shop</main>',
  ],
  'eaa-accessibility-statement': [
    '<footer><a href="/privacy">Privacy</a></footer>',
    '<footer><a href="/privacy">Privacy</a> · <a href="/accessibility">Accessibility Statement</a></footer>',
  ],
  'gdpr-google-fonts': [
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">',
    '<link rel="stylesheet" href="/assets/fonts/inter.css">',
  ],
  'gdpr-third-party-cdn': [
    '<script src="https://cdn.jsdelivr.net/npm/pkg/dist/app.min.js"></script>',
    '<script src="/assets/vendor/app.min.js" defer></script>',
  ],
  'gdpr-tracker-before-consent': [
    '<script src="https://www.googletagmanager.com/gtag/js?id=G-ID"></script>',
    '<script type="text/plain" data-consent-category="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-ID"></script>',
  ],
  'gdpr-consent-mode-v2-missing': [
    'gtag("config", "G-ID");',
    'gtag("consent", "default", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", wait_for_update: 500 }); gtag("config", "G-ID");',
  ],
  'gdpr-consent-mode-wait-for-update': [
    'gtag("consent", "default", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });',
    'gtag("consent", "default", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", wait_for_update: 500 });',
  ],
  'eu-ai-act-chatbot-disclosure': [
    '<div id="ai-chatbot">Support chat</div>',
    '<div id="ai-chatbot" aria-label="AI assistant chat"><p>You are chatting with an AI assistant.</p></div>',
  ],
  'eu-ai-act-synthetic-label': [
    '<figure data-ai-generated="true"><img src="/look.jpg" alt="Lookbook"></figure>',
    '<figure data-ai-generated="true"><img src="/look.jpg" alt="Lookbook"><figcaption>AI-generated image</figcaption></figure>',
  ],
  'cwv-render-blocking-script': [
    '<script src="/assets/app.js"></script>',
    '<script src="/assets/app.js" defer></script>',
  ],
  'cwv-img-missing-dimensions': [
    '<img src="/product.jpg" alt="Product">',
    '<img src="/product.jpg" alt="Product" width="800" height="600">',
  ],
  'cwv-hero-img-lazy': [
    '<img src="/hero.jpg" alt="Hero" loading="lazy">',
    '<img src="/hero.jpg" alt="Hero" fetchpriority="high" width="1200" height="640">',
  ],
  'cwv-font-display-swap': [
    '@font-face { font-family: Brand; src: url("/brand.woff2"); }',
    '@font-face { font-family: Brand; src: url("/brand.woff2"); font-display: swap; }',
  ],
  'seo-robots-noindex': [
    '<meta name="robots" content="noindex,nofollow">',
    '<meta name="robots" content="index,follow">',
  ],
  'ai-seo-jsonld-missing': [
    '</head>',
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Storefront"}</script></head>',
  ],
  'rkn-foreign-gtm': [
    '<script src="https://www.googletagmanager.com/gtm.js?id=GTM-ID"></script>',
    '<!-- Replace with first-party local analytics loader -->',
  ],
  'rkn-foreign-fonts': [
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">',
    '<link rel="stylesheet" href="/assets/fonts/inter.css">',
  ],
  'rkn-form-missing-consent': [
    '<form><input type="email" name="email"><button>Send</button></form>',
    '<form><input type="email" name="email"><label><input type="checkbox" name="pdn_consent" required> I consent to personal data processing</label><button>Send</button></form>',
  ],
});

const SEV_RANK = { critical: 0, serious: 1, moderate: 2, minor: 3 };

export function buildProUpsellSummary(domain, context = {}) {
  const counts = context.counts || { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const totalViolations = Number(context.totalIssues || 0);
  const allIssues = Array.isArray(context.issues) ? context.issues : [];
  let readyAutoFixPatches = 0;
  const matchedRules = new Set();
  let topMatch = null;
  let topRank = 99;

  for (const item of allIssues) {
    if (Object.hasOwn(TEASER_PATCH_LIBRARY, item.ruleId)) {
      readyAutoFixPatches++;
      matchedRules.add(item.ruleId);
      const rank = SEV_RANK[item.severity] ?? 9;
      if (!topMatch || rank < topRank) {
        topMatch = item;
        topRank = rank;
      }
    }
  }

  const teaserPatchPreview = topMatch
    ? {
        ruleId: topMatch.ruleId,
        severity: topMatch.severity,
        standard: topMatch.standard || 'Storefront Compliance',
        current: TEASER_PATCH_LIBRARY[topMatch.ruleId][0],
        patched: TEASER_PATCH_LIBRARY[topMatch.ruleId][1],
        remainingLockedCount: Math.max(0, readyAutoFixPatches - 1),
      }
    : null;

  const previewedPatches = teaserPatchPreview ? 1 : 0;
  const lockedAutoFixPatches = Math.max(0, readyAutoFixPatches - previewedPatches);
  const checkoutUrls = buildProCheckoutLinks({ tool: TOOL_SLUG, issues: totalViolations });

  return {
    tool: TOOL_SLUG,
    domain: domain || 'wcag_eaa',
    criticalViolations: Number(counts.critical || 0),
    seriousViolations: Number(counts.serious || 0),
    totalViolations,
    readyAutoFixPatches,
    uniqueFixableRules: matchedRules.size,
    previewedPatches,
    lockedAutoFixPatches,
    teaserPatchPreview,
    checkoutUrls,
    plans: [
      { id: 'pro_key_29', tier: 'solo', priceEur: 29, seats: 1, billing: 'one_time', label: '€29 Solo Pro Key', url: checkoutUrls.proKey29 },
      { id: 'team_annual_99', tier: 'team', priceEur: 99, seats: 5, billing: 'annual', label: '€99/yr Team Pro', url: checkoutUrls.teamAnnual99 },
      { id: 'agency_290', tier: 'agency', priceEur: 290, seats: 15, billing: 'one_time', label: '€290 Agency + Invoice', url: checkoutUrls.agency290Invoice },
      { id: 'enterprise_590', tier: 'enterprise', priceEur: 590, seats: 50, billing: 'one_time', label: '€590 Enterprise White-Label CI', url: checkoutUrls.enterprise590 },
    ],
    unlockCommand: 'export EAA_LICENSE_KEY="EFP1.<payload>.<signature>"',
  };
}

const DOMAIN_EXPOSURE = {
  wcag_eaa: 'EU European Accessibility Act (Directive (EU) 2019/882) & WCAG 2.2 AA storefront compliance',
  gdpr_consent: 'GDPR Art. 6/7, ePrivacy Art. 5(3) pre-consent tracking, Google Consent Mode v2 & EU AI Act Art. 50',
  cwv_ai_seo: 'Core Web Vitals (LCP / CLS / TTFB) conversion speed & AI Search / Schema.org indexability',
  rkn_152fz: 'Cross-border personal data transfer, third-party script localization & separate form consent checks',
};

const DOMAIN_FINANCIAL_EXPOSURE = {
  wcag_eaa: 'EAA Directive (EU) 2019/882 statutory fines up to €100,000 per non-compliant EU storefront plus market restriction orders.',
  gdpr_consent: 'GDPR Art. 83(5) fines up to €20M / 4% global turnover + EU AI Act Art. 50 up to €15M / 3% turnover + Google Ads Consent Mode v2 attribution loss.',
  cwv_ai_seo: 'Slow LCP/CLS scripts and blocked schema cost 7–15% storefront checkout conversion and cut AI-search citation visibility.',
  rkn_152fz: 'Cross-border personal data & consent form violations expose operators to statutory administrative penalties and blocking orders.',
};

const DFY_UPGRADE_BY_DOMAIN = {
  wcag_eaa: {
    name: 'Agency / Core EAA & WCAG 2.2 AA Pack + EFP1 Key (48h)',
    priceEur: 290,
    checkoutUrl: LAVA_LINKS.eaaCore290,
    invoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.home,
  },
  gdpr_consent: {
    name: 'GDPR & Google Consent Mode v2 Pack + EFP1 Key (48h)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.gdprConsent490,
    invoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.gdpr,
  },
  cwv_ai_seo: {
    name: 'Core Web Vitals & EU AI Act Speed Pack + EFP1 Key (48h)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.cwvAiSpeed490,
    invoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.aiSpeed,
  },
  rkn_152fz: {
    name: 'Team Pro Annual DevTools License (EFP1 · 12 Months)',
    priceEur: 99,
    checkoutUrl: STOREFRONT_URLS.proAnnual99,
    invoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.home,
  },
};

const RECOMMENDED_BY_DOMAIN = {
  wcag_eaa: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    storefrontUrl: STOREFRONT_URLS.solo29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    agencyInvoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.home,
  },
  gdpr_consent: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    storefrontUrl: STOREFRONT_URLS.solo29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    agencyInvoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.gdpr,
  },
  cwv_ai_seo: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    storefrontUrl: STOREFRONT_URLS.solo29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    agencyInvoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.aiSpeed,
  },
  rkn_152fz: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    storefrontUrl: STOREFRONT_URLS.solo29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    agencyInvoiceUrl: STOREFRONT_URLS.agency290Invoice,
    detailsUrl: STOREFRONT_URLS.home,
  },
};

export function buildUpgradeBanner(domain, score, grade, counts, totalIssues, omittedDuplicates = 0) {
  if (totalIssues <= 0) return null;
  const links = buildProCheckoutLinks({ tool: TOOL_SLUG, issues: totalIssues });
  const dupPart = omittedDuplicates > 0 ? ` (${omittedDuplicates} duplicate locator(s) omitted in free preview)` : '';
  const highCount = (counts.critical || 0) + (counts.serious || 0);
  const countLead = highCount > 0
    ? `${counts.critical} critical + ${counts.serious} serious blocker(s) found`
    : `${totalIssues} moderate/minor finding(s) found`;
  return (
    `[PRO UNLOCK] ${countLead} (Score ${score}/100, Grade ${grade})${dupPart}. `
    + `Set EAA_LICENSE_KEY (EFP1.*) to unlock 25-URL MCP batches, all locators, SARIF 2.1.0 & White-Label HTML/PDF: `
    + `€29 Pro Key (${links.proKey29} | ${LAVA_LINKS.proKey29}) | €99/yr Team Annual (${links.teamAnnual99}) | €290 Agency Invoice (${links.agency290Invoice}) | €590 Enterprise (${links.enterprise590}).`
  );
}

export function buildRiskSummary(domain, score, grade, counts, totalIssues, issues = [], options = {}) {
  const riskLevel = counts.critical > 0
    ? 'critical'
    : counts.serious > 0
      ? 'high'
      : counts.moderate > 0
        ? 'medium'
        : totalIssues > 0
          ? 'low'
          : 'clean';

  const topBlockers = issues.slice(0, 3).map((i) => `${i.ruleId} [${i.severity}] @ L${i.line}`);
  const headline = totalIssues === 0
    ? `PASS (${score}/100, Grade ${grade}) — 0 static blockers detected.`
    : `${riskLevel.toUpperCase()} RISK (${score}/100, Grade ${grade}) — ${totalIssues} finding(s): ${counts.critical} critical, ${counts.serious} serious, ${counts.moderate} moderate, ${counts.minor} minor.`;

  const summary = {
    riskLevel,
    score,
    grade,
    headline,
    regulatoryScope: DOMAIN_EXPOSURE[domain] || DOMAIN_EXPOSURE.wcag_eaa,
    ...(totalIssues > 0 ? { statutoryExposure: DOMAIN_FINANCIAL_EXPOSURE[domain] || DOMAIN_FINANCIAL_EXPOSURE.wcag_eaa } : {}),
    topBlockers,
  };

  if (!options.whiteLabel && !options.licensed && totalIssues > 0) {
    summary.nextAction = buildUpgradeBanner(domain, score, grade, counts, totalIssues, options.omittedDuplicates || 0);
  }

  return summary;
}

export function buildAgentExecutiveMarkdown(report) {
  const rs = report?.riskSummary || {};
  const up = report?.upgrade || {};
  const upsell = report?.proUpsellSummary || buildProUpsellSummary('wcag_eaa', {
    counts: report?.counts,
    totalIssues: report?.totalIssues,
    issues: report?.issues,
  });
  const totalIssues = Number(report?.totalIssues || 0);
  const omitted = Number(report?.omittedDuplicateInstances || 0);
  const links = upsell.checkoutUrls;
  const lines = [
    `### Storefront Compliance Summary — ${report?.target || 'target'}`,
    `- **Score:** ${report?.score ?? 0}/100 (Grade ${report?.grade ?? 'F'}) · **Risk:** ${String(rs.riskLevel || 'unknown').toUpperCase()} · **Findings:** ${totalIssues} (${upsell.criticalViolations} critical, ${upsell.seriousViolations} serious)`,
    totalIssues > 0
      ? `- **Financial / Statutory Exposure:** ${rs.statutoryExposure || DOMAIN_FINANCIAL_EXPOSURE.wcag_eaa}`
      : '- **Scope Note:** 0 static blockers detected; live-browser color contrast, keyboard focus-order & legal Annex V checks still apply.',
  ];
  if (upsell.readyAutoFixPatches > 0) {
    lines.push(`- **Ready Auto-Fix Patches Unlocked in Pro:** ${upsell.readyAutoFixPatches} across ${upsell.uniqueFixableRules} rule(s) (${upsell.previewedPatches} teaser previewed below, ${upsell.lockedAutoFixPatches} more unlocked with an \`EFP1\` key).`);
  }
  if (omitted > 0) {
    lines.push(`- **Locked in Free Preview:** ${omitted} duplicate locator instance(s) omitted (free tier returns 1 representative locator per rule).`);
  }
  if (upsell.teaserPatchPreview) {
    lines.push(
      `- **Teaser Patch Preview (\`${upsell.teaserPatchPreview.ruleId}\` · ${upsell.teaserPatchPreview.severity}):**`,
      '```text',
      `Current: ${upsell.teaserPatchPreview.current}`,
      `Patched: ${upsell.teaserPatchPreview.patched}`,
      '```',
    );
  }
  lines.push(
    '- **Unlock Full Pro / Team / Agency / Enterprise (`EFP1` Offline Key — 1 key unlocks MCP + CLI + n8n + VS Code + Chrome/Firefox):**',
    `  - **€29 Solo Pro Key (1 seat · 100% credit · zero auto-renew):** ${links.proKey29} · Direct Lava.top: ${LAVA_LINKS.proKey29}`,
    `  - **€99/yr Team Annual (5 seats · 25-URL MCP batch + 100-page CLI + 50-URL n8n):** ${links.teamAnnual99}`,
    `  - **€290 Agency / Core + EFP1 Key (15 seats + 48h fixes + B2B Invoice):** ${links.agency290Invoice} · Direct Lava.top: ${LAVA_LINKS.eaaCore290}`,
    `  - **€590 Enterprise White-Label + CI Shield (50 seats · 50-URL MCP · zero-leak HTML/PDF/SARIF):** ${links.enterprise590} · Direct Lava.top: ${LAVA_LINKS.agencyWhiteLabel590}`,
    '- **Activation:** set `EAA_LICENSE_KEY="EFP1...."` in your MCP server env or pass `licenseKey` per tool call. B2B EU/UK/US SEPA/ACH VAT invoice via EasyStaff: ' + links.agency290Invoice,
  );
  if (up.agencyWhiteLabelPortal) {
    lines.push(`- **Agency Portal:** ${up.agencyWhiteLabelPortal}`);
  }
  return lines.join('\n');
}

export function buildUpgradeInfo(domain, context = {}) {
  const recommended = RECOMMENDED_BY_DOMAIN[domain] || RECOMMENDED_BY_DOMAIN.wcag_eaa;
  const dfyUpgrade = DFY_UPGRADE_BY_DOMAIN[domain] || DFY_UPGRADE_BY_DOMAIN.wcag_eaa;
  const upsell = buildProUpsellSummary(domain, context);
  const links = upsell.checkoutUrls;
  const banner = context.totalIssues > 0
    ? buildUpgradeBanner(
        domain,
        context.score ?? 0,
        context.grade ?? 'F',
        context.counts || { critical: 0, serious: 0, moderate: 0, minor: 0 },
        context.totalIssues,
        context.omittedDuplicates || 0
      )
    : `[PRO UNLOCK] Clean 1-URL preview — set EAA_LICENSE_KEY (EFP1.*) to unlock 25-URL MCP batches, SARIF 2.1.0 & zero-leak White-Label HTML/PDF: €29 Pro Key (${links.proKey29} | ${LAVA_LINKS.proKey29}) | €99/yr Team Annual (${links.teamAnnual99}) | €290 Agency Invoice (${links.agency290Invoice}) | €590 Enterprise (${links.enterprise590}).`;

  return {
    upgradeBanner: banner,
    freeTierScope: 'Single URL per MCP tool call — static diagnostic preview (1 representative locator per rule, no multi-URL batch, no White-Label HTML/PDF/SARIF exports).',
    notIncludedInFreeTier: [
      'Multi-domain / multi-URL batch audits (up to 25 URLs Pro / 50 URLs Enterprise per MCP call)',
      'All duplicate finding instances (free tier returns 1 representative locator per rule)',
      'CI/CD SARIF 2.1.0 & print-ready White-Label Agency HTML/PDF exports',
      'Team CI seat licensing (5 Team / 15 Agency / 50 Enterprise) & 48h production theme diffs + legal VPAT 2.5 / EAA Annex V documentation',
    ],
    proKeyUnlocks: {
      envVar: 'EAA_LICENSE_KEY',
      keyPrefix: 'EFP1.*',
      activationHint: 'Set EAA_LICENSE_KEY="EFP1...." in your MCP config env or pass licenseKey per call — 1 key works offline across MCP, CLI, n8n, VS Code & Chrome/Firefox extensions.',
      features: [
        'Multi-URL batch audits (urls: [...] up to 25 Pro / 50 Enterprise storefront URLs per call)',
        'Full un-truncated instance locators across all matched rules',
        'Zero-leak White-Label Agency HTML/PDF & CI/CD SARIF 2.1.0 report exports',
      ],
    },
    proUpsellSummary: upsell,
    pricingLadder: PRO_LADDER,
    upgradeIncludes: [
      '€29 Solo Pro Key (EFP1 offline Ed25519 license key — 100% credited toward Team or Agency within 14 days)',
      '€99/yr Team Pro Annual Pass (EFP1 5-seat 12-month license across CLI, MCP, n8n & VS Code)',
      '€290 Agency / Core Bundle + EFP1 Key (15-seat multi-client White-Label + 48h 5-template code remediation & Annex V)',
      '€590 Enterprise White-Label + CI Shield Pack + Enterprise EFP1 Key (50 seats, 50-URL MCP batch, unbranded client PDF/HTML + legal VPAT/Annex V)',
    ],
    recommendedProKey: recommended,
    recommendedFixPack: recommended,
    doneForYouUpgrade: dfyUpgrade,
    storefrontCheckoutLinks: links,
    directCheckoutLavaTop: {
      proKeyEur29: LAVA_LINKS.proKey29,
      proAnnualEur99: links.teamAnnual99,
      agencyCoreEur290: LAVA_LINKS.eaaCore290,
      gdprConsentEur490: LAVA_LINKS.gdprConsent490,
      cwvAiSpeedEur490: LAVA_LINKS.cwvAiSpeed490,
      agencyWhiteLabelEur590: LAVA_LINKS.agencyWhiteLabel590,
    },
    browserExtensionsFiveLang: BROWSER_EXTENSION_URLS,
    agencyWhiteLabelPortal: STOREFRONT_URLS.agencyWhiteLabel,
    b2bInvoiceOption: `EU/UK/US VAT-compliant SEPA/ACH invoice via EasyStaff (${links.agency290Invoice})`,
    asyncTextSupportEmail: 'alexey@eaafixpack.com',
  };
}
