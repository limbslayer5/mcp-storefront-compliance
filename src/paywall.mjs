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
  home: 'https://eaafixpack.com/?utm_source=npm&utm_medium=mcp-server',
  proAnnual99: 'https://eaafixpack.com/?utm_source=npm&utm_medium=mcp-server&plan=pro-annual-99#pricing',
  gdpr: 'https://eaafixpack.com/gdpr/?utm_source=npm&utm_medium=mcp-server',
  aiSpeed: 'https://eaafixpack.com/ai-speed/?utm_source=npm&utm_medium=mcp-server',
  agencyWhiteLabel: 'https://eaafixpack.com/agency-whitelabel-eaa.html?utm_source=npm&utm_medium=mcp-server',
});

export const PRO_LADDER = Object.freeze([
  Object.freeze({
    id: 'pro_key_29',
    tier: 'solo',
    name: 'Pro Key (EFP1 · Offline Ed25519 License Key)',
    priceEur: 29,
    billing: 'one_time',
    creditNote: '100% credited toward Pro Annual (€99) or Agency (€290/€590) within 14 days',
    checkoutUrl: LAVA_LINKS.proKey29,
    unlocks: 'Up to 25-URL MCP batches, full duplicate locators, CI/CD SARIF 2.1.0 & White-Label HTML across CLI, MCP, n8n & VS Code',
  }),
  Object.freeze({
    id: 'pro_annual_99',
    tier: 'pro',
    name: 'Pro Annual Pass (EFP1 · 12-Month DevTools License)',
    priceEur: 99,
    billing: 'annual',
    checkoutUrl: STOREFRONT_URLS.proAnnual99,
    unlocks: 'Full-year offline EFP1 key for CLI (100-page crawl), MCP (25 URLs), n8n (50 URLs) & VS Code White-Label exports',
  }),
  Object.freeze({
    id: 'agency_core_290',
    tier: 'agency',
    name: 'Agency / Core Pack + EFP1 License Key',
    priceEur: 290,
    billing: 'one_time',
    checkoutUrl: LAVA_LINKS.eaaCore290,
    unlocks: 'Multi-client Agency EFP1 key + 48h 5-template code remediation & legal EAA Annex V package',
  }),
]);

const DOMAIN_EXPOSURE = {
  wcag_eaa: 'EU European Accessibility Act (Directive (EU) 2019/882) & WCAG 2.2 AA storefront compliance',
  gdpr_consent: 'GDPR Art. 6/7, ePrivacy Art. 5(3) pre-consent tracking, Google Consent Mode v2 & EU AI Act Art. 50',
  cwv_ai_seo: 'Core Web Vitals (LCP / CLS / TTFB) conversion speed & AI Search / Schema.org indexability',
  rkn_152fz: 'Cross-border personal data transfer, third-party script localization & separate form consent checks',
};

const DFY_UPGRADE_BY_DOMAIN = {
  wcag_eaa: {
    name: 'Agency / Core EAA & WCAG 2.2 AA Pack + EFP1 Key (48h)',
    priceEur: 290,
    checkoutUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.home,
  },
  gdpr_consent: {
    name: 'GDPR & Google Consent Mode v2 Pack + EFP1 Key (48h)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.gdprConsent490,
    detailsUrl: STOREFRONT_URLS.gdpr,
  },
  cwv_ai_seo: {
    name: 'Core Web Vitals & EU AI Act Speed Pack + EFP1 Key (48h)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.cwvAiSpeed490,
    detailsUrl: STOREFRONT_URLS.aiSpeed,
  },
  rkn_152fz: {
    name: 'Pro Annual DevTools License (EFP1 · 12 Months)',
    priceEur: 99,
    checkoutUrl: STOREFRONT_URLS.proAnnual99,
    detailsUrl: STOREFRONT_URLS.home,
  },
};

const RECOMMENDED_BY_DOMAIN = {
  wcag_eaa: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.home,
  },
  gdpr_consent: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.gdpr,
  },
  cwv_ai_seo: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.aiSpeed,
  },
  rkn_152fz: {
    name: 'Pro Key (EFP1 · Instant Offline DevTools License Key)',
    priceEur: 29,
    checkoutUrl: LAVA_LINKS.proKey29,
    annualUrl: STOREFRONT_URLS.proAnnual99,
    agencyUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.home,
  },
};

export function buildUpgradeBanner(domain, score, grade, counts, totalIssues, omittedDuplicates = 0) {
  if (totalIssues <= 0) return null;
  const dupPart = omittedDuplicates > 0 ? ` (${omittedDuplicates} duplicate locator(s) omitted in free preview)` : '';
  return (
    `[PRO UNLOCK] ${counts.critical} critical + ${counts.serious} serious blocker(s) found (Score ${score}/100, Grade ${grade})${dupPart}. `
    + `Set EAA_LICENSE_KEY (EFP1.*) to unlock 25-URL MCP batches, all locators, SARIF 2.1.0 & White-Label HTML: `
    + `€29 Pro Key (${LAVA_LINKS.proKey29}) | €99/yr Pro Annual (${STOREFRONT_URLS.proAnnual99}) | €290 Agency/Core (${LAVA_LINKS.eaaCore290}) | €590 Agency White-Label (${LAVA_LINKS.agencyWhiteLabel590}).`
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
    topBlockers,
  };

  if (!options.whiteLabel && !options.licensed && totalIssues > 0) {
    summary.nextAction = buildUpgradeBanner(domain, score, grade, counts, totalIssues, options.omittedDuplicates || 0);
  }

  return summary;
}

export function buildUpgradeInfo(domain, context = {}) {
  const recommended = RECOMMENDED_BY_DOMAIN[domain] || RECOMMENDED_BY_DOMAIN.wcag_eaa;
  const dfyUpgrade = DFY_UPGRADE_BY_DOMAIN[domain] || DFY_UPGRADE_BY_DOMAIN.wcag_eaa;
  const banner = context.totalIssues > 0
    ? buildUpgradeBanner(
        domain,
        context.score ?? 0,
        context.grade ?? 'F',
        context.counts || { critical: 0, serious: 0, moderate: 0, minor: 0 },
        context.totalIssues,
        context.omittedDuplicates || 0
      )
    : `[PRO UNLOCK] Clean 1-URL preview — set EAA_LICENSE_KEY (EFP1.*) to unlock 25-URL MCP batches, SARIF 2.1.0 & zero-leak White-Label HTML: €29 Pro Key (${LAVA_LINKS.proKey29}) | €99/yr Pro Annual (${STOREFRONT_URLS.proAnnual99}) | €290 Agency/Core (${LAVA_LINKS.eaaCore290}) | €590 Agency White-Label (${LAVA_LINKS.agencyWhiteLabel590}).`;

  return {
    upgradeBanner: banner,
    freeTierScope: 'Single URL per MCP tool call — static diagnostic preview (1 representative locator per rule, no multi-URL batch, no White-Label HTML/SARIF exports).',
    notIncludedInFreeTier: [
      'Multi-domain / multi-URL batch audits (up to 25 URLs per MCP call)',
      'All duplicate finding instances (free tier returns 1 representative locator per rule)',
      'CI/CD SARIF 2.1.0 & print-ready White-Label Agency HTML/PDF exports',
      '48h production theme diffs & legal VPAT 2.5 / EAA Annex V documentation',
    ],
    proKeyUnlocks: {
      envVar: 'EAA_LICENSE_KEY',
      keyPrefix: 'EFP1.*',
      features: [
        'Multi-URL batch audits (urls: [...] up to 25 storefront URLs per call)',
        'Full un-truncated instance locators across all matched rules',
        'Zero-leak White-Label Agency HTML/PDF & CI/CD SARIF 2.1.0 report exports',
      ],
    },
    pricingLadder: PRO_LADDER,
    upgradeIncludes: [
      '€29 Pro Key (EFP1 offline Ed25519 license key — 100% credited toward Annual or Agency within 14 days)',
      '€99/yr Pro Annual Pass (EFP1 12-month license across CLI, MCP, n8n & VS Code)',
      '€290 Agency / Core Bundle + EFP1 Key (multi-client White-Label + 48h 5-template code remediation & Annex V)',
      '€590 Agency White-Label + CI Shield Pack + Agency EFP1 Key (unbranded client PDF/HTML + legal VPAT/Annex V)',
    ],
    recommendedProKey: recommended,
    recommendedFixPack: recommended,
    doneForYouUpgrade: dfyUpgrade,
    directCheckoutLavaTop: {
      proKeyEur29: LAVA_LINKS.proKey29,
      proAnnualEur99: STOREFRONT_URLS.proAnnual99,
      agencyCoreEur290: LAVA_LINKS.eaaCore290,
      gdprConsentEur490: LAVA_LINKS.gdprConsent490,
      cwvAiSpeedEur490: LAVA_LINKS.cwvAiSpeed490,
      agencyWhiteLabelEur590: LAVA_LINKS.agencyWhiteLabel590,
    },
    browserExtensionsFiveLang: BROWSER_EXTENSION_URLS,
    agencyWhiteLabelPortal: STOREFRONT_URLS.agencyWhiteLabel,
    b2bInvoiceOption: 'EU/UK/US VAT-compliant SEPA/ACH invoice via EasyStaff on request',
    asyncTextSupportEmail: 'alexey@eaafixpack.com',
  };
}
