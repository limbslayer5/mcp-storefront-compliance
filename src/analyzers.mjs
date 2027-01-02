import { buildProUpsellSummary, buildRiskSummary, buildUpgradeInfo } from './paywall.mjs';

const BCP47_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const GOOGLE_FONTS_RE = /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^\s"'`<>)]*/gi;
const THIRD_PARTY_CDN_RE = /https?:\/\/(?:cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|use\.typekit\.net|kit\.fontawesome\.com|ajax\.googleapis\.com)[^\s"'`<>)]*/gi;
const TRACKER_SCRIPT_RE = /(?:https?:)?\/\/(?:(?:www\.)?googletagmanager\.com\/(?:gtag\/js|gtm\.js)|(?:www\.)?google-analytics\.com\/analytics\.js|connect\.facebook\.net\/[^"'`\s<>]*fbevents\.js|analytics\.tiktok\.com\/i18n\/pixel|static\.hotjar\.com\/c\/hotjar|snap\.licdn\.com\/li\.lms-analytics|www\.clarity\.ms\/tag)/gi;
const CHAT_WIDGET_RE = /(?:chatbase\.co\/(?:embed|chatbot)|cdn\.botpress\.cloud\/webchat|widget\.intercom\.io|code\.tidio\.co)/i;
const CHAT_ATTR_RE = /(?:^|[\s:_-])(?:ai[-_]?chat(?:bot)?|chat[-_]?bot|ai[-_]?(?:assistant|agent)|chatgpt)(?:$|[\s:_-])/i;
const CHAT_DISCLOSURE_RE = /\b(?:AI|artificial intelligence)[ -]+(?:(?:powered|based|driven)[ -]+)?(?:chat(?:bot)?|bot|assistant|agent|support|helper)\b|\b(?:chat(?:ting)?|interact(?:ing)?)\s+(?:with|to)\s+(?:an?\s+)?(?:AI|artificial intelligence)\b|\bpowered by\s+(?:an?\s+)?(?:AI|artificial intelligence)\b/i;
const SYNTHETIC_ATTR_RE = /(?:^|[\s:_-])(?:ai[-_](?:generated|content|created)|generated[-_]by[-_]ai|synthetic[-_](?:content|media|image|video|audio)|deepfake)(?:$|[\s:_-])/i;
const SYNTHETIC_DISCLOSURE_RE = /\b(?:AI|artificial intelligence)[ -](?:generated|created|manipulated|synthesi[sz]ed)\b|\b(?:generated|created)\s+(?:by|with|using)\s+(?:generative\s+)?(?:AI|artificial intelligence)\b|\bsynthetic\s+(?:content|media|video|audio|image)\b/i;
const STATEMENT_RE = /(?:accessib|a11y|barrierefrei|accessibilit|accesibilidad|toegankelijk|tillg[a\u00e4]nglig|tilg[a\u00e6]ngelig)/i;
const SKIP_LINK_RE = /skip\s+to\s+(?:main|content)|jump\s+to\s+(?:main|content)|zum\s+hauptinhalt|aller\s+au\s+contenu/i;

// Unicode-escaped patterns to detect Russian privacy/consent cues without literal Cyrillic in source
const POLICY_HREF_RE = /(?:privacy|policy|politika|pdn|personal|konfidenc|soglashen|data-protection)/i;
const POLICY_TEXT_RE = /(?:privacy\s*policy|personal\s*data|\u043f\u043e\u043b\u0438\u0442\u0438\u043a[\u0430\u0438\u0435\u0439\u0443]|\u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0445\s+\u0434\u0430\u043d\u043d\u044b\u0445|\u043a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d)/i;
const CONSENT_TEXT_RE = /(?:consent|agree|personal\s*data|pdn|\u0441\u043e\u0433\u043b\u0430\u0441|\u043e\u0431\u0440\u0430\u0431\u043e\u0442\u043a[\u0443\u0438\u0435]\s+\u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d|\u043f\u0434\u043d)/i;
const BUNDLED_CONSENT_RE = /(?:terms\s+of\s+service|public\s+offer|marketing|newsletter|\u043e\u0444\u0435\u0440\u0442|\u0440\u0435\u043a\u043b\u0430\u043c|\u0440\u0430\u0441\u0441\u044b\u043b\u043a)/i;
const PDN_FIELD_RE = /(?:email|e-mail|phone|tel|name|fio|surname|address|inn|passport|\u0438\u043c\u044f|\u0444\u0430\u043c\u0438\u043b|\u0442\u0435\u043b\u0435\u0444\u043e\u043d|\u043f\u043e\u0447\u0442)/i;
const COOKIE_NOTICE_RE = /(?:cookie|cookies|\u043a\u0443\u043a\u0438|\u0444\u0430\u0439\u043b[\u044b\u043e\u0432]*\s+cookie|\u043c\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043a)/i;

const SEVERITY_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };

const RKN_FOREIGN_RULES = [
  {
    id: 'rkn-foreign-ga',
    severity: 'critical',
    service: 'Google Analytics',
    standard: '152-FZ Art. 12 & Art. 18(5) · CoAP Art. 13.11',
    hosts: ['google-analytics.com', 'analytics.google.com', 'ssl.google-analytics.com'],
  },
  {
    id: 'rkn-foreign-gtm',
    severity: 'critical',
    service: 'Google Tag Manager',
    standard: '152-FZ Art. 12 & Art. 18(5) · CoAP Art. 13.11',
    hosts: ['googletagmanager.com'],
  },
  {
    id: 'rkn-foreign-fonts',
    severity: 'serious',
    service: 'Foreign Web Fonts (Google Fonts / Typekit / Bunny)',
    standard: '152-FZ Art. 12 & Art. 18(5) · CoAP Art. 13.11',
    hosts: ['fonts.googleapis.com', 'fonts.gstatic.com', 'use.typekit.net', 'fonts.bunny.net'],
  },
  {
    id: 'rkn-foreign-captcha',
    severity: 'critical',
    service: 'Foreign CAPTCHA (reCAPTCHA / Turnstile / hCaptcha)',
    standard: '152-FZ Art. 12 & Art. 18(5) · 420-FZ',
    hosts: ['recaptcha.net', 'recaptcha.google.com', 'recaptchaenterprise.googleapis.com', 'hcaptcha.com'],
    urlPatterns: [
      /(?:^|\.)(?:google|gstatic)\.com\/recaptcha(?:\/|$)/i,
      /challenges\.cloudflare\.com\/(?:cdn-cgi\/challenge-platform\/[^?#]*\/)?turnstile/i,
    ],
  },
  {
    id: 'rkn-foreign-video-maps',
    severity: 'serious',
    service: 'Foreign Video / Maps Embed (YouTube / Vimeo / Google Maps)',
    standard: '152-FZ Art. 12 · CoAP Art. 13.11',
    hosts: ['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'ytimg.com', 'vimeo.com', 'player.vimeo.com', 'maps.googleapis.com', 'maps.gstatic.com'],
    urlPatterns: [/(?:^|\.)google\.com\/maps\/embed\b/i],
  },
  {
    id: 'rkn-foreign-form-handler',
    severity: 'critical',
    service: 'Foreign Form / Lead Processor (23-FZ Localization Risk)',
    standard: '152-FZ Art. 18(5) (23-FZ Localization) · CoAP Art. 13.11(8)',
    hosts: [
      'formspree.io',
      'forms.gle',
      'typeform.com',
      'tally.so',
      'jotform.com',
      'wufoo.com',
      'formstack.com',
      'hsforms.com',
      'list-manage.com',
      'mailchimp.com',
      'getresponse.com',
      'airtable.com',
    ],
    urlPatterns: [/(?:^|\.)docs\.google\.com\/forms\b/i],
  },
  {
    id: 'rkn-foreign-cdn',
    severity: 'serious',
    service: 'Foreign Public CDN (cdnjs / jsDelivr / unpkg / jQuery / FontAwesome)',
    standard: '152-FZ Art. 12 & Art. 18(5) · CoAP Art. 13.11',
    hosts: ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'code.jquery.com', 'kit.fontawesome.com'],
  },
  {
    id: 'rkn-foreign-wp-leak',
    severity: 'serious',
    service: 'WordPress / Automattic Foreign Request (s.w.org / Gravatar / Jetpack)',
    standard: '152-FZ Art. 12 & Art. 18(5)',
    hosts: ['stats.wp.com', 's.w.org', 'gravatar.com', 'i0.wp.com', 'i1.wp.com', 'i2.wp.com'],
  },
  {
    id: 'rkn-foreign-meta-ads',
    severity: 'critical',
    service: 'Meta Pixel / Google Ads / DoubleClick',
    standard: '152-FZ Art. 12 · CoAP Art. 13.11',
    hosts: ['connect.facebook.net', 'pixel.facebook.com', 'doubleclick.net', 'googlesyndication.com', 'googleadservices.com'],
    urlPatterns: [/(?:^|\.)facebook\.com\/tr\b/i],
  },
  {
    id: 'rkn-foreign-replay-telemetry',
    severity: 'critical',
    service: 'Foreign Session Replay / Telemetry / Chat (Hotjar / Clarity / Sentry / Intercom / HubSpot / Crisp)',
    standard: '152-FZ Art. 12 & Art. 18(5) · 420-FZ',
    hosts: [
      'hotjar.com',
      'hotjar.io',
      'clarity.ms',
      'cloudflareinsights.com',
      'sentry.io',
      'firebaseio.com',
      'firebasedatabase.app',
      'intercom.io',
      'intercomcdn.com',
      'zendesk.com',
      'zdassets.com',
      'hs-scripts.com',
      'tawk.to',
      'crisp.chat',
      'elfsight.com',
      'calendly.com',
      'analytics.tiktok.com',
      'snap.licdn.com',
    ],
  },
];

function lineAt(source, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i++) {
    if (source.charCodeAt(i) === 10) line++;
  }
  return line;
}

function maskHtmlComments(html) {
  return String(html || '').replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
}

function parseAttrs(raw) {
  const attrs = Object.create(null);
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(raw || ''))) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildLocator(tag, attrs = {}, extra = '') {
  let sel = tag;
  if (attrs.id) sel += `#${String(attrs.id).trim().slice(0, 40)}`;
  else if (attrs.name) sel += `[name="${String(attrs.name).trim().slice(0, 40)}"]`;
  else if (attrs.class) {
    const cls = String(attrs.class).trim().split(/\s+/).slice(0, 2).join('.');
    if (cls) sel += `.${cls.slice(0, 48)}`;
  }
  if (attrs.src) sel += `[src="${String(attrs.src).trim().slice(0, 72)}"]`;
  else if (attrs.href && tag !== 'html') sel += `[href="${String(attrs.href).trim().slice(0, 72)}"]`;
  else if (attrs.action) sel += `[action="${String(attrs.action).trim().slice(0, 72)}"]`;
  if (extra) sel += ` (${String(extra).slice(0, 64)})`;
  return sel;
}

function hasCompleteConsentModeV2(text) {
  if (!/gtag\s*\(\s*['"`]consent['"`]\s*,\s*['"`]default['"`]/i.test(text)) return false;
  return ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization'].every((sig) =>
    new RegExp(`['"\`]?${sig}['"\`]?\\s*:\\s*['"\`]denied['"\`]`, 'i').test(text)
  );
}

function hasConsentGateBefore(text, offset) {
  const before = text.slice(Math.max(0, offset - 320), offset);
  return /(?:has(?:Marketing|Analytics|Cookie)?Consent|consentGranted|Cookiebot\.consent|type\s*=\s*["']text\/plain["']|data-cookieconsent|data-consent-category)/i.test(before);
}

function finalizeReport(tool, domain, target, issues, metrics = {}, options = {}) {
  const licensed = Boolean(options.licensed);
  const whiteLabel = Boolean(options.whiteLabel && licensed);
  const sorted = [...issues].sort((a, b) => {
    const sevDiff = (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9);
    if (sevDiff !== 0) return sevDiff;
    return (a.line || 0) - (b.line || 0);
  });

  const counts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const item of sorted) {
    if (Object.hasOwn(counts, item.severity)) counts[item.severity]++;
  }

  let reportedIssues;
  let uniqueRuleCount;
  if (licensed) {
    reportedIssues = sorted;
    uniqueRuleCount = new Set(sorted.map((i) => i.ruleId)).size;
  } else {
    // Keep 1 representative locator per distinct ruleId in free MCP diagnostics (prevents raw bulk remediation scraping)
    const seenRules = new Set();
    reportedIssues = [];
    for (const item of sorted) {
      if (seenRules.has(item.ruleId)) continue;
      seenRules.add(item.ruleId);
      reportedIssues.push(item);
    }
    uniqueRuleCount = reportedIssues.length;
  }
  const omittedDuplicateInstances = Math.max(0, sorted.length - reportedIssues.length);

  const penalty = counts.critical * 16 + counts.serious * 9 + counts.moderate * 4 + counts.minor * 2;
  const score = Math.max(0, 100 - penalty);
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

  const report = {
    tool,
    target,
    auditedAt: new Date().toISOString(),
    diagnosticScope: licensed ? 'licensed_pro_audit' : 'single_url_static_preview',
    legalNotice: 'Static CI/IDE diagnostic preview only — not a legal VPAT 2.5 / EAA Annex V compliance package or production theme patch.',
    score,
    grade,
    passed: counts.critical === 0 && counts.serious === 0,
    totalIssues: sorted.length,
    uniqueRulesTriggered: uniqueRuleCount,
    omittedDuplicateInstances,
    counts,
    riskSummary: buildRiskSummary(domain, score, grade, counts, sorted.length, reportedIssues, {
      whiteLabel,
      licensed,
      omittedDuplicates: omittedDuplicateInstances,
    }),
    metrics,
    issues: reportedIssues,
  };
  if (!whiteLabel && !licensed) {
    const context = {
      score,
      grade,
      counts,
      totalIssues: sorted.length,
      omittedDuplicates: omittedDuplicateInstances,
      issues: sorted,
    };
    report.proUpsellSummary = buildProUpsellSummary(domain, context);
    report.upgrade = buildUpgradeInfo(domain, context);
  }
  return report;
}

export function analyzeWcagEaa(html, options = {}) {
  const source = String(html || '');
  const target = String(options.target || 'inline-html');
  const masked = maskHtmlComments(source);
  const issues = [];

  const labelForIds = new Set();
  const wrappedLabelRanges = [];
  const labelRe = /<label\b([^>]*)>([\s\S]*?)<\/label>/gi;
  let m;
  while ((m = labelRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    if (attrs.for) labelForIds.add(attrs.for.trim());
    wrappedLabelRanges.push([m.index, m.index + m[0].length]);
  }
  const insideLabel = (idx) => wrappedLabelRanges.some(([s, e]) => idx > s && idx < e);

  // 1. <html lang>
  const htmlTag = /<html\b([^>]*)>/i.exec(masked);
  if (htmlTag) {
    const attrs = parseAttrs(htmlTag[1]);
    const lang = (attrs.lang || '').trim();
    if (!lang || !BCP47_RE.test(lang)) {
      issues.push({
        ruleId: 'wcag-html-lang',
        severity: 'critical',
        standard: 'WCAG 2.2 AA · 3.1.1',
        message: 'Root <html> tag is missing a valid BCP 47 lang attribute.',
        locator: 'html',
        line: lineAt(source, htmlTag.index),
      });
    }
  }

  // 2. <title>
  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(masked);
  if (!titleMatch || !stripTags(titleMatch[1])) {
    issues.push({
      ruleId: 'wcag-document-title',
      severity: 'serious',
      standard: 'WCAG 2.2 AA · 2.4.2',
      message: 'Document is missing a non-empty <title> element.',
      locator: 'head > title',
      line: titleMatch ? lineAt(source, titleMatch.index) : 1,
    });
  }

  // 3. Viewport zoom lock
  const metaRe = /<meta\b([^>]*)>/gi;
  while ((m = metaRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    if ((attrs.name || '').toLowerCase() !== 'viewport') continue;
    const content = (attrs.content || '').toLowerCase();
    const maxScale = content.match(/maximum-scale\s*=\s*([0-9.]+)/);
    if (/user-scalable\s*=\s*(?:no|0)\b/.test(content) || (maxScale && Number(maxScale[1]) < 2)) {
      issues.push({
        ruleId: 'wcag-viewport-zoom',
        severity: 'critical',
        standard: 'WCAG 2.2 AA · 1.4.4',
        message: 'Viewport meta restricts pinch-to-zoom below 200%.',
        locator: `meta[name="viewport"][content="${(attrs.content || '').slice(0, 64)}"]`,
        line: lineAt(source, m.index),
      });
    }
  }

  // 4. Images missing alt
  let missingAltCount = 0;
  const imgRe = /<img\b([^>]*)>/gi;
  while ((m = imgRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    const role = (attrs.role || '').toLowerCase();
    if (attrs['aria-hidden'] === 'true' || role === 'presentation' || role === 'none') continue;
    if (!Object.hasOwn(attrs, 'alt')) {
      missingAltCount++;
      if (missingAltCount <= 15) {
        issues.push({
          ruleId: 'wcag-img-alt',
          severity: 'critical',
          standard: 'WCAG 2.2 AA · 1.1.1',
          message: 'Image element is missing an alt attribute.',
          locator: buildLocator('img', attrs),
          line: lineAt(source, m.index),
        });
      }
    }
  }

  // 5. Unnamed buttons
  let unnamedButtons = 0;
  const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
  while ((m = btnRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    if (attrs['aria-hidden'] === 'true') continue;
    const inner = m[2];
    const hasName = Boolean(
      stripTags(inner) ||
        attrs['aria-label'] ||
        attrs['aria-labelledby'] ||
        attrs.title ||
        /<img\b[^>]*\balt\s*=\s*["'][^"']+["']/i.test(inner)
    );
    if (!hasName) {
      unnamedButtons++;
      if (unnamedButtons <= 15) {
        issues.push({
          ruleId: 'wcag-button-name',
          severity: 'critical',
          standard: 'WCAG 2.2 AA · 4.1.2',
          message: 'Interactive <button> has no programmatically determinable accessible name.',
          locator: buildLocator('button', attrs),
          line: lineAt(source, m.index),
        });
      }
    }
  }

  // 6. Unnamed links + Accessibility statement + skip link
  let hasStatement = false;
  let hasSkipLink = false;
  let unnamedLinks = 0;
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  while ((m = linkRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    if (attrs['aria-hidden'] === 'true') continue;
    const inner = m[2];
    const text = stripTags(inner);
    if (STATEMENT_RE.test(attrs.href || '') || STATEMENT_RE.test(text)) hasStatement = true;
    if ((attrs.href || '').startsWith('#') && SKIP_LINK_RE.test(text)) hasSkipLink = true;
    if (Object.hasOwn(attrs, 'href')) {
      const hasName = Boolean(
        text ||
          attrs['aria-label'] ||
          attrs['aria-labelledby'] ||
          attrs.title ||
          /<img\b[^>]*\balt\s*=\s*["'][^"']+["']/i.test(inner)
      );
      if (!hasName) {
        unnamedLinks++;
        if (unnamedLinks <= 15) {
          issues.push({
            ruleId: 'wcag-link-name',
            severity: 'serious',
            standard: 'WCAG 2.2 AA · 2.4.4',
            message: 'Anchor link with href has no accessible name.',
            locator: buildLocator('a', attrs),
            line: lineAt(source, m.index),
          });
        }
      }
    }
  }

  // 7. Unlabeled form controls
  let unlabeledControls = 0;
  const fieldRe = /<(input|select|textarea)\b([^>]*)>/gi;
  while ((m = fieldRe.exec(masked))) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    if (attrs['aria-hidden'] === 'true') continue;
    const type = (attrs.type || 'text').toLowerCase();
    if (tag === 'input' && ['hidden', 'submit', 'reset', 'button', 'image'].includes(type)) continue;
    const hasLabel = Boolean(
      (attrs.id && labelForIds.has(attrs.id.trim())) ||
        insideLabel(m.index) ||
        attrs['aria-label'] ||
        attrs['aria-labelledby'] ||
        attrs.title
    );
    if (!hasLabel) {
      unlabeledControls++;
      if (unlabeledControls <= 15) {
        issues.push({
          ruleId: 'wcag-form-label',
          severity: 'critical',
          standard: 'WCAG 2.2 AA · 1.3.1 / 3.3.2',
          message: `Form control <${tag}> lacks an associated programmatic label.`,
          locator: buildLocator(tag, attrs, type !== 'text' ? `type=${type}` : ''),
          line: lineAt(source, m.index),
        });
      }
    }
  }

  // 8. Clickable non-semantic elements
  const nonSemRe = /<(div|span)\b([^>]*\bonclick\s*=[^>]*)>/gi;
  while ((m = nonSemRe.exec(masked))) {
    const attrs = parseAttrs(m[2]);
    if (!attrs.role || !Object.hasOwn(attrs, 'tabindex')) {
      issues.push({
        ruleId: 'wcag-clickable-non-semantic',
        severity: 'serious',
        standard: 'WCAG 2.2 AA · 2.1.1',
        message: `Clickable <${m[1]}> lacks keyboard role and tabindex.`,
        locator: buildLocator(m[1].toLowerCase(), attrs),
        line: lineAt(source, m.index),
      });
    }
  }

  // 9. Positive tabindex
  const posTabRe = /<([a-z][a-z0-9-]*)\b([^>]*\btabindex\s*=\s*["']?([1-9]\d*)["']?[^>]*)>/gi;
  while ((m = posTabRe.exec(masked))) {
    const attrs = parseAttrs(m[2]);
    issues.push({
      ruleId: 'wcag-positive-tabindex',
      severity: 'serious',
      standard: 'WCAG 2.2 AA · 2.4.3',
      message: `Positive tabindex="${m[3]}" breaks natural keyboard focus order.`,
      locator: buildLocator(m[1].toLowerCase(), attrs, `tabindex=${m[3]}`),
      line: lineAt(source, m.index),
    });
  }

  // 10. Focus outline removed in inline CSS
  const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  while ((m = styleRe.exec(masked))) {
    if (/:focus(?!-visible|:not\(:focus-visible\))[^{]*\{[^}]*outline\s*:\s*(?:none|0(?:\s*!important)?)/i.test(m[1])) {
      issues.push({
        ruleId: 'wcag-focus-outline',
        severity: 'serious',
        standard: 'WCAG 2.2 AA · 2.4.7',
        message: 'Inline stylesheet suppresses :focus outline without a visible focus-visible fallback.',
        locator: 'style (:focus)',
        line: lineAt(source, m.index),
      });
    }
  }

  // 11. Full-page landmarks & EAA Annex V statement
  const hasMain = /<main\b|role\s*=\s*["']main["']/i.test(masked);
  if (/<body\b/i.test(masked)) {
    if (!hasMain) {
      issues.push({
        ruleId: 'wcag-landmark-main',
        severity: 'moderate',
        standard: 'WCAG 2.2 AA · 2.4.1',
        message: 'Page does not define a <main> landmark region.',
        locator: 'body',
        line: 1,
      });
    }
    if (!hasSkipLink) {
      issues.push({
        ruleId: 'wcag-skip-link',
        severity: 'minor',
        standard: 'WCAG 2.2 AA · 2.4.1',
        message: 'No skip-to-main-content anchor detected near the top of the document.',
        locator: 'body > header',
        line: 1,
      });
    }
    if (!hasStatement) {
      issues.push({
        ruleId: 'eaa-accessibility-statement',
        severity: 'moderate',
        standard: 'EAA Directive (EU) 2019/882 Annex V',
        message: 'No public Accessibility Statement link detected on the page.',
        locator: 'footer',
        line: 1,
      });
    }
  }

  return finalizeReport('audit_wcag_eaa', 'wcag_eaa', target, issues, {
    missingAltCount,
    unnamedButtons,
    unnamedLinks,
    unlabeledControls,
    hasMainLandmark: hasMain,
    hasAccessibilityStatement: hasStatement,
  }, options);
}

export function analyzeGdprConsent(html, options = {}) {
  const source = String(html || '');
  const target = String(options.target || 'inline-html');
  const masked = maskHtmlComments(source);
  const issues = [];

  // 1. External Google Fonts
  let googleFontsCount = 0;
  GOOGLE_FONTS_RE.lastIndex = 0;
  let m;
  while ((m = GOOGLE_FONTS_RE.exec(masked))) {
    googleFontsCount++;
    if (googleFontsCount === 1) {
      issues.push({
        ruleId: 'gdpr-google-fonts',
        severity: 'critical',
        standard: 'GDPR Art. 6(1) · LG Muenchen I',
        message: 'External Google Fonts request leaks visitor IP addresses without prior consent.',
        locator: `link/css[href="${m[0].slice(0, 72)}"]`,
        line: lineAt(source, m.index),
      });
    }
  }

  // 2. Third-party CDNs
  let thirdPartyCdnCount = 0;
  THIRD_PARTY_CDN_RE.lastIndex = 0;
  while ((m = THIRD_PARTY_CDN_RE.exec(masked))) {
    thirdPartyCdnCount++;
    if (thirdPartyCdnCount <= 3) {
      issues.push({
        ruleId: 'gdpr-third-party-cdn',
        severity: 'moderate',
        standard: 'GDPR Art. 6(1)(a)',
        message: 'External public CDN asset transmits visitor IP before consent.',
        locator: `resource[url="${m[0].slice(0, 72)}"]`,
        line: lineAt(source, m.index),
      });
    }
  }

  // 3. Pre-consent trackers & Google Consent Mode v2
  const consentV2Detected = hasCompleteConsentModeV2(masked);
  const hasWaitForUpdate = /wait_for_update\s*:\s*\d+/i.test(masked);
  let googleTagOffset = -1;
  let preConsentTrackers = 0;

  TRACKER_SCRIPT_RE.lastIndex = 0;
  while ((m = TRACKER_SCRIPT_RE.exec(masked))) {
    const hit = m[0];
    const isGoogle = /googletagmanager\.com|google-analytics\.com/i.test(hit);
    if (isGoogle && googleTagOffset === -1) googleTagOffset = m.index;
    const gated = hasConsentGateBefore(masked, m.index);
    if (!gated && !(isGoogle && consentV2Detected)) {
      preConsentTrackers++;
      issues.push({
        ruleId: 'gdpr-tracker-before-consent',
        severity: 'critical',
        standard: 'ePrivacy Art. 5(3) & GDPR Art. 7',
        message: 'Marketing or analytics tracker loads without verified pre-consent gating.',
        locator: `script[src="${hit.slice(0, 72)}"]`,
        line: lineAt(source, m.index),
      });
    }
  }

  if (googleTagOffset >= 0 && !consentV2Detected) {
    issues.push({
      ruleId: 'gdpr-consent-mode-v2-missing',
      severity: 'serious',
      standard: 'Google Consent Mode v2 (EEA/UK)',
      message: 'Google tag detected without all 4 default-denied Consent Mode v2 signals before tag load.',
      locator: 'head > script (gtag consent default)',
      line: lineAt(source, googleTagOffset),
    });
  } else if (googleTagOffset >= 0 && consentV2Detected && !hasWaitForUpdate) {
    issues.push({
      ruleId: 'gdpr-consent-mode-wait-for-update',
      severity: 'minor',
      standard: 'Google Consent Mode v2 · Asynchronous CMP Timing',
      message: 'Consent Mode v2 defaults omit wait_for_update for asynchronous CMP initialization.',
      locator: 'head > script (gtag consent default)',
      line: lineAt(source, googleTagOffset),
    });
  }

  // 4. EU AI Act Art. 50 disclosures
  const plainText = stripTags(masked);
  const widgetRe = /<(div|section|aside|iframe|script)\b([^>]*)>/gi;
  let foundChat = false;
  let foundSynth = false;
  while ((m = widgetRe.exec(masked))) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    const idClass = `${attrs.id || ''} ${attrs.class || ''} ${Object.keys(attrs).filter((k) => k.startsWith('data-')).join(' ')}`;
    const src = attrs.src || '';
    if (!foundChat && (CHAT_ATTR_RE.test(idClass) || CHAT_WIDGET_RE.test(src))) {
      foundChat = true;
      if (!CHAT_DISCLOSURE_RE.test(plainText) && !CHAT_DISCLOSURE_RE.test(attrs['aria-label'] || '')) {
        issues.push({
          ruleId: 'eu-ai-act-chatbot-disclosure',
          severity: 'moderate',
          standard: 'EU AI Act · Reg (EU) 2024/1689 Art. 50(1)',
          message: 'AI chat widget detected without clear visible AI interaction disclosure.',
          locator: buildLocator(tag, attrs),
          line: lineAt(source, m.index),
        });
      }
    }
    const genVal = (attrs['data-generated-by'] || attrs['data-ai'] || '').toLowerCase();
    if (!foundSynth && (SYNTHETIC_ATTR_RE.test(idClass) || /^(?:ai|generated|synthetic)$/.test(genVal))) {
      foundSynth = true;
      if (!SYNTHETIC_DISCLOSURE_RE.test(plainText) && !SYNTHETIC_DISCLOSURE_RE.test(attrs['aria-label'] || '')) {
        issues.push({
          ruleId: 'eu-ai-act-synthetic-label',
          severity: 'moderate',
          standard: 'EU AI Act · Reg (EU) 2024/1689 Art. 50(4) (deployer disclosure; Art. 50(2) applies to AI providers)',
          message: 'AI-generated or synthetic content marker detected without visible disclosure label.',
          locator: buildLocator(tag, attrs),
          line: lineAt(source, m.index),
        });
      }
    }
  }

  return finalizeReport('audit_gdpr_consent', 'gdpr_consent', target, issues, {
    googleFontsCount,
    thirdPartyCdnCount,
    preConsentTrackers,
    consentModeV2Detected: consentV2Detected,
    hasWaitForUpdate,
  }, options);
}

export function analyzeCwvAiSeo(html, options = {}) {
  const source = String(html || '');
  const target = String(options.target || 'inline-html');
  const ttfbMs = typeof options.ttfbMs === 'number' ? options.ttfbMs : null;
  const htmlBytes = typeof options.htmlBytes === 'number' ? options.htmlBytes : Buffer.byteLength(source, 'utf8');
  const masked = maskHtmlComments(source);
  const issues = [];

  const headMatch = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(masked);
  const headStart = headMatch ? headMatch.index : -1;
  const headHtml = headMatch ? headMatch[0] : '';

  // 1. Render-blocking scripts in <head>
  let blockingScripts = 0;
  let m;
  if (headStart >= 0) {
    const scriptRe = /<script\b([^>]*)>/gi;
    while ((m = scriptRe.exec(headHtml))) {
      const attrs = parseAttrs(m[1]);
      if (!attrs.src) continue;
      const type = (attrs.type || '').toLowerCase();
      if (type === 'module' || type === 'application/ld+json' || type === 'text/plain') continue;
      if (!Object.hasOwn(attrs, 'async') && !Object.hasOwn(attrs, 'defer')) {
        blockingScripts++;
        if (blockingScripts <= 8) {
          issues.push({
            ruleId: 'cwv-render-blocking-script',
            severity: 'serious',
            standard: 'Core Web Vitals · FCP / LCP',
            message: 'Synchronous <script> in <head> blocks initial rendering without defer or async.',
            locator: buildLocator('script', attrs),
            line: lineAt(source, headStart + m.index),
          });
        }
      }
    }
  }

  // 2. Images missing width/height (CLS) and lazy hero image (LCP)
  let imagesWithoutDimensions = 0;
  let imgIndex = 0;
  const imgRe = /<img\b([^>]*)>/gi;
  while ((m = imgRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    const line = lineAt(source, m.index);
    if (attrs['aria-hidden'] !== 'true' && (!attrs.width || !attrs.height)) {
      imagesWithoutDimensions++;
      if (imagesWithoutDimensions <= 8) {
        issues.push({
          ruleId: 'cwv-img-missing-dimensions',
          severity: 'moderate',
          standard: 'Core Web Vitals · CLS',
          message: 'Image lacks explicit width and height attributes, risking layout shift (CLS).',
          locator: buildLocator('img', attrs),
          line,
        });
      }
    }
    if (imgIndex === 0 && (attrs.loading || '').toLowerCase() === 'lazy') {
      issues.push({
        ruleId: 'cwv-hero-img-lazy',
        severity: 'serious',
        standard: 'Core Web Vitals · LCP',
        message: 'First/hero image uses loading="lazy", delaying Largest Contentful Paint (LCP).',
        locator: buildLocator('img', attrs, 'loading=lazy'),
        line,
      });
    }
    imgIndex++;
  }

  // 3. @font-face font-display
  const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  while ((m = styleRe.exec(masked))) {
    if (/@font-face\s*\{[^}]*\}/i.test(m[1]) && !/font-display\s*:\s*(?:swap|optional|fallback)/i.test(m[1])) {
      issues.push({
        ruleId: 'cwv-font-display-swap',
        severity: 'minor',
        standard: 'Core Web Vitals · FCP / CLS',
        message: '@font-face rule omits font-display: swap, risking invisible text (FOIT).',
        locator: 'style (@font-face)',
        line: lineAt(source, m.index),
      });
    }
  }

  // 4. Payload & TTFB
  if (htmlBytes > 250 * 1024) {
    issues.push({
      ruleId: 'cwv-large-html-payload',
      severity: 'moderate',
      standard: 'Core Web Vitals · TTFB / FCP',
      message: `HTML document payload is ${Math.round(htmlBytes / 1024)} KB (exceeds 250 KB target).`,
      locator: 'document',
      line: 1,
    });
  }
  if (ttfbMs !== null && ttfbMs > 800) {
    issues.push({
      ruleId: 'cwv-slow-ttfb',
      severity: 'serious',
      standard: 'Core Web Vitals · TTFB',
      message: `Server TTFB measured ${ttfbMs} ms (exceeds 800 ms good threshold).`,
      locator: 'http-response',
      line: 1,
    });
  }

  // 5. AI-Search & Technical SEO signals
  let hasDescription = false;
  let hasOgTitle = false;
  let hasOgImage = false;
  let hasNoindex = false;
  const metaRe = /<meta\b([^>]*)>/gi;
  while ((m = metaRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    const name = (attrs.name || '').toLowerCase();
    const prop = (attrs.property || '').toLowerCase();
    const content = (attrs.content || '').trim();
    if (name === 'description' && content.length >= 20) hasDescription = true;
    if (prop === 'og:title' && content) hasOgTitle = true;
    if (prop === 'og:image' && content) hasOgImage = true;
    if (name === 'robots' && /\bnoindex\b/i.test(content)) {
      hasNoindex = true;
      issues.push({
        ruleId: 'seo-robots-noindex',
        severity: 'critical',
        standard: 'Technical SEO / AI Indexing',
        message: 'Meta robots directive contains noindex, blocking search and AI retrieval crawlers.',
        locator: `meta[name="robots"][content="${content.slice(0, 48)}"]`,
        line: lineAt(source, m.index),
      });
    }
  }

  const hasCanonical = /<link\b[^>]*\brel\s*=\s*["']?canonical["']?[^>]*\bhref\s*=\s*["'][^"']+["']/i.test(masked);
  const jsonLdMatches = [...masked.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const h1Matches = [...masked.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];

  if (!hasDescription) {
    issues.push({
      ruleId: 'seo-meta-description',
      severity: 'moderate',
      standard: 'Technical SEO · Snippet Clarity',
      message: 'Missing or overly short <meta name="description"> tag.',
      locator: 'head > meta[name="description"]',
      line: 1,
    });
  }
  if (!hasCanonical) {
    issues.push({
      ruleId: 'seo-canonical-missing',
      severity: 'moderate',
      standard: 'Technical SEO · Canonicalization',
      message: 'Page omits a <link rel="canonical"> URL.',
      locator: 'head > link[rel="canonical"]',
      line: 1,
    });
  }
  if (!hasOgTitle || !hasOgImage) {
    issues.push({
      ruleId: 'seo-open-graph-incomplete',
      severity: 'minor',
      standard: 'Social & AI Preview Metadata',
      message: 'Incomplete Open Graph metadata (missing og:title or og:image).',
      locator: 'head > meta[property^="og:"]',
      line: 1,
    });
  }
  if (jsonLdMatches.length === 0) {
    issues.push({
      ruleId: 'ai-seo-jsonld-missing',
      severity: 'moderate',
      standard: 'AI Search / Schema.org Structured Data',
      message: 'No application/ld+json Schema.org entity graph detected for AI answer engines.',
      locator: 'head > script[type="application/ld+json"]',
      line: 1,
    });
  }
  if (h1Matches.length === 0) {
    issues.push({
      ruleId: 'seo-h1-missing',
      severity: 'moderate',
      standard: 'Semantic SEO & Heading Hierarchy',
      message: 'Document contains no primary <h1> heading.',
      locator: 'body',
      line: 1,
    });
  } else if (h1Matches.length > 1) {
    issues.push({
      ruleId: 'seo-multiple-h1',
      severity: 'minor',
      standard: 'Semantic SEO & Heading Hierarchy',
      message: `Document contains ${h1Matches.length} <h1> headings instead of a single primary headline.`,
      locator: 'h1',
      line: lineAt(source, h1Matches[1].index),
    });
  }

  return finalizeReport('audit_cwv_ai_seo', 'cwv_ai_seo', target, issues, {
    ttfbMs,
    htmlBytes,
    blockingScripts,
    imagesWithoutDimensions,
    jsonLdCount: jsonLdMatches.length,
    h1Count: h1Matches.length,
    hasCanonical,
    hasNoindex,
  }, options);
}

function matchRknForeignUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  const fullNoProto = `${host}${parsed.pathname}`;
  for (const rule of RKN_FOREIGN_RULES) {
    const hostHit = rule.hosts.some((h) => host === h || host.endsWith(`.${h}`));
    const patternHit = Array.isArray(rule.urlPatterns) && rule.urlPatterns.some((re) => re.test(fullNoProto));
    if (hostHit || patternHit) {
      return { ...rule, matchedHost: host, matchedUrl: `${parsed.origin}${parsed.pathname}`.slice(0, 84) };
    }
  }
  return null;
}

export function analyzeRkn152Fz(html, options = {}) {
  const source = String(html || '');
  const target = String(options.target || 'inline-html');
  const masked = maskHtmlComments(source);
  const issues = [];
  const seenForeign = new Set();

  const recordForeign = (rawUrl, locatorTag, line) => {
    const hit = matchRknForeignUrl(rawUrl);
    if (!hit) return;
    const key = `${hit.id}|${hit.matchedHost}`;
    if (seenForeign.has(key)) return;
    seenForeign.add(key);
    issues.push({
      ruleId: hit.id,
      severity: hit.severity,
      standard: hit.standard,
      message: `Cross-border third-party resource detected: ${hit.service} (${hit.matchedHost}).`,
      locator: `${locatorTag}[url="${hit.matchedUrl}"]`,
      line,
    });
  };

  // 1. Tag resource attributes
  const tagRe = /<(script|link|iframe|img|embed|object|form)\b([^>]*)>/gi;
  let m;
  while ((m = tagRe.exec(masked))) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    const line = lineAt(source, m.index);
    if (tag === 'link' && attrs.href) recordForeign(attrs.href, 'link', line);
    else if (tag === 'form' && attrs.action) recordForeign(attrs.action, 'form', line);
    else if (tag === 'object' && attrs.data) recordForeign(attrs.data, 'object', line);
    else if (attrs.src) recordForeign(attrs.src, tag, line);
  }

  // 2. Inline CSS and inline script URLs
  const urlScanRe = /(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s'"`)<>\\]*)?/gi;
  const styleScriptRe = /<(style|script)\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/\1>/gi;
  while ((m = styleScriptRe.exec(masked))) {
    const tag = m[1].toLowerCase();
    const line = lineAt(source, m.index);
    for (const u of m[2].matchAll(urlScanRe)) {
      recordForeign(u[0], `inline-${tag}`, line);
    }
  }

  // 3. CAPTCHA data-sitekey markup
  const captchaMarkupRe = /<(?:div|span|button)\b([^>]*\bdata-sitekey\s*=[^>]*)>/gi;
  while ((m = captchaMarkupRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    const cls = attrs.class || '';
    if (/\b(?:g-recaptcha|h-captcha|cf-turnstile)\b/.test(cls)) {
      const key = 'rkn-foreign-captcha|markup';
      if (!seenForeign.has(key)) {
        seenForeign.add(key);
        issues.push({
          ruleId: 'rkn-foreign-captcha-markup',
          severity: 'critical',
          standard: '152-FZ Art. 12 & Art. 18(5) · 420-FZ',
          message: 'Foreign CAPTCHA widget container markup detected.',
          locator: buildLocator('div', attrs),
          line: lineAt(source, m.index),
        });
      }
    }
  }

  // 4. Privacy Policy anchor check
  let hasPolicyLink = false;
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  while ((m = anchorRe.exec(masked))) {
    const attrs = parseAttrs(m[1]);
    const text = stripTags(m[2]);
    if (POLICY_HREF_RE.test(attrs.href || '') || POLICY_TEXT_RE.test(text)) {
      hasPolicyLink = true;
      break;
    }
  }
  if (!hasPolicyLink) {
    issues.push({
      ruleId: 'rkn-missing-privacy-policy',
      severity: 'serious',
      standard: '152-FZ Art. 18.1(2) · CoAP Art. 13.11(3)',
      message: 'No visible public Privacy / Personal Data Processing Policy link detected.',
      locator: 'footer',
      line: 1,
    });
  }

  // 5. Personal data forms (156-FZ separate consent requirement since 01.09.2025)
  let pdnFormCount = 0;
  const formRe = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  while ((m = formRe.exec(masked))) {
    const formAttrs = parseAttrs(m[1]);
    const formBody = m[2];
    const formLine = lineAt(source, m.index);
    const formLoc = buildLocator('form', formAttrs);
    if ((formAttrs.role || '').toLowerCase() === 'search') continue;

    let hasPdnField = false;
    const consentBoxes = [];

    for (const im of formBody.matchAll(/<(input|textarea)\b([^>]*)>/gi)) {
      const tag = im[1].toLowerCase();
      const ia = parseAttrs(im[2]);
      const type = tag === 'textarea' ? 'textarea' : (ia.type || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'search'].includes(type)) continue;
      const hint = `${ia.name || ''} ${ia.id || ''} ${ia.placeholder || ''} ${ia['aria-label'] || ''}`;
      if (type === 'checkbox') {
        const afterText = stripTags(formBody.slice(im.index, im.index + 320));
        if (CONSENT_TEXT_RE.test(`${hint} ${afterText}`)) {
          consentBoxes.push({
            checked: Object.hasOwn(ia, 'checked'),
            required: Object.hasOwn(ia, 'required') || ia['aria-required'] === 'true',
            bundled: BUNDLED_CONSENT_RE.test(afterText),
            locator: buildLocator('input', ia, 'type=checkbox'),
          });
        }
      } else if (['email', 'tel'].includes(type) || PDN_FIELD_RE.test(hint)) {
        hasPdnField = true;
      }
    }

    if (!hasPdnField) continue;
    pdnFormCount++;

    if (consentBoxes.length === 0) {
      issues.push({
        ruleId: 'rkn-form-missing-consent',
        severity: 'critical',
        standard: '152-FZ Art. 9(1) & 156-FZ (Separate Consent) · CoAP Art. 13.11',
        message: 'Personal data form lacks a separate unchecked consent checkbox.',
        locator: formLoc,
        line: formLine,
      });
    } else {
      if (consentBoxes.some((c) => c.checked)) {
        issues.push({
          ruleId: 'rkn-form-prechecked-consent',
          severity: 'critical',
          standard: '152-FZ Art. 9(1) · CoAP Art. 13.11',
          message: 'Personal data consent checkbox is pre-checked by default.',
          locator: consentBoxes.find((c) => c.checked).locator,
          line: formLine,
        });
      }
      if (!consentBoxes.some((c) => c.required)) {
        issues.push({
          ruleId: 'rkn-form-consent-optional',
          severity: 'moderate',
          standard: '152-FZ Art. 9(1)',
          message: 'Consent checkbox is not marked required or aria-required="true".',
          locator: consentBoxes[0].locator,
          line: formLine,
        });
      }
      if (consentBoxes.some((c) => c.bundled)) {
        issues.push({
          ruleId: 'rkn-form-bundled-consent',
          severity: 'serious',
          standard: '156-FZ Separate Personal Data Consent Rule',
          message: 'Consent checkbox appears bundled with offer terms or marketing subscription.',
          locator: consentBoxes.find((c) => c.bundled).locator,
          line: formLine,
        });
      }
    }
  }

  // 6. Cookie notice check
  const hasCookieNotice = COOKIE_NOTICE_RE.test(stripTags(masked));
  if (!hasCookieNotice) {
    issues.push({
      ruleId: 'rkn-missing-cookie-notice',
      severity: 'minor',
      standard: '152-FZ Art. 18.1 · Telemetry / Cookie Transparency',
      message: 'No visible cookie or analytics telemetry notice detected in static markup.',
      locator: 'body',
      line: 1,
    });
  }

  return finalizeReport('audit_rkn_152fz', 'rkn_152fz', target, issues, {
    foreignServicesDetected: seenForeign.size,
    pdnFormsAudited: pdnFormCount,
    hasPolicyLink,
    hasCookieNotice,
  }, options);
}
