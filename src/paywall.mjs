export const LAVA_LINKS = Object.freeze({
  impulse1Page29: 'https://app.lava.top/products/91680051-ff8e-4fc9-80cd-661042fdad23?currency=EUR&language=en',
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
  gdpr: 'https://eaafixpack.com/gdpr/?utm_source=npm&utm_medium=mcp-server',
  aiSpeed: 'https://eaafixpack.com/ai-speed/?utm_source=npm&utm_medium=mcp-server',
  agencyWhiteLabel: 'https://eaafixpack.com/agency-whitelabel-eaa.html?utm_source=npm&utm_medium=mcp-server',
});

const RECOMMENDED_BY_DOMAIN = {
  wcag_eaa: {
    name: 'Core EAA / WCAG 2.2 AA Fix Pack (48h merge-ready .patch)',
    priceEur: 290,
    checkoutUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.home,
  },
  gdpr_consent: {
    name: 'GDPR & Google Consent Mode v2 Fix Pack (48h merge-ready .patch)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.gdprConsent490,
    detailsUrl: STOREFRONT_URLS.gdpr,
  },
  cwv_ai_seo: {
    name: 'Core Web Vitals & EU AI Act Speed Fix Pack (48h merge-ready .patch)',
    priceEur: 490,
    checkoutUrl: LAVA_LINKS.cwvAiSpeed490,
    detailsUrl: STOREFRONT_URLS.aiSpeed,
  },
  rkn_152fz: {
    name: 'Storefront Cross-Border & Compliance Fix Pack (48h merge-ready .patch)',
    priceEur: 290,
    checkoutUrl: LAVA_LINKS.eaaCore290,
    detailsUrl: STOREFRONT_URLS.home,
  },
};

export function buildUpgradeInfo(domain) {
  const recommended = RECOMMENDED_BY_DOMAIN[domain] || RECOMMENDED_BY_DOMAIN.wcag_eaa;
  return {
    freeTierScope: 'Single URL per MCP tool call — static diagnostic preview (1 representative locator per rule, no code patches, no legal VPAT/Annex V or White-Label PDF exports).',
    notIncludedInFreeTier: [
      'Multi-URL or sitemap crawling',
      'Full production theme .patch fix files',
      'Legal VPAT 2.5 / EAA Annex V compliance documentation',
      'Client-ready White-Label agency PDF/HTML deliverables',
    ],
    upgradeIncludes: [
      '€29 Starter 1-Page Quick Fix (24h turnaround, 100% credited toward Core/Agency)',
      '€290 Core / Agency 5-Template Fix Pack (48h merge-ready .patch files + EAA Annex V)',
      '€590 Agency White-Label + CI Shield Pack (unbranded client PDF/HTML + legal VPAT/Annex V + signed EFP1 license)',
    ],
    recommendedFixPack: recommended,
    directCheckoutLavaTop: {
      impulse1PageFixPackEur29: LAVA_LINKS.impulse1Page29,
      coreEaaFixPackEur290: LAVA_LINKS.eaaCore290,
      gdprConsentFixPackEur490: LAVA_LINKS.gdprConsent490,
      cwvAiSpeedFixPackEur490: LAVA_LINKS.cwvAiSpeed490,
      agencyWhiteLabelPackEur590: LAVA_LINKS.agencyWhiteLabel590,
    },
    browserExtensionsFiveLang: BROWSER_EXTENSION_URLS,
    agencyWhiteLabelPortal: STOREFRONT_URLS.agencyWhiteLabel,
    b2bInvoiceOption: 'EU/UK/US VAT-compliant SEPA/ACH invoice via EasyStaff on request',
    asyncTextSupportEmail: 'alexey@eaafixpack.com',
  };
}
