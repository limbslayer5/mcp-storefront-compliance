import { createPublicKey, verify } from 'node:crypto';

// Public SPKI DER key (base64) — safe to publish in MIT source. Private signing key never leaves the operator environment.
export const DEFAULT_PUBLIC_KEY_SPKI_B64 = 'MCowBQYDK2VwAyEAau61L9+ZygCT9P0lSxwBu8rbtJbNuMfJkfLt+A0U7y0=';
export const FREE_MAX_URLS = 1;
export const PRO_MAX_URLS = 25;
export const ENTERPRISE_MAX_URLS = 50;
export const TOOL_SLUG = 'mcp-storefront-compliance';

const VALID_TIERS = new Set(['solo', 'pro', 'team', 'agency', 'enterprise']);

export const TIER_ENTITLEMENTS = Object.freeze({
  community: Object.freeze({
    seats: 1,
    maxUrlsPerCall: FREE_MAX_URLS,
    fullDuplicateLocators: false,
    whiteLabelHtmlExport: false,
    whiteLabelPdfExport: false,
    sarif21Export: false,
    teamSeatsEnabled: false,
    enterpriseAuditTrail: false,
  }),
  solo: Object.freeze({
    seats: 1,
    maxUrlsPerCall: PRO_MAX_URLS,
    fullDuplicateLocators: true,
    whiteLabelHtmlExport: true,
    whiteLabelPdfExport: true,
    sarif21Export: true,
    teamSeatsEnabled: false,
    enterpriseAuditTrail: false,
  }),
  pro: Object.freeze({
    seats: 5,
    maxUrlsPerCall: PRO_MAX_URLS,
    fullDuplicateLocators: true,
    whiteLabelHtmlExport: true,
    whiteLabelPdfExport: true,
    sarif21Export: true,
    teamSeatsEnabled: true,
    enterpriseAuditTrail: false,
  }),
  team: Object.freeze({
    seats: 5,
    maxUrlsPerCall: PRO_MAX_URLS,
    fullDuplicateLocators: true,
    whiteLabelHtmlExport: true,
    whiteLabelPdfExport: true,
    sarif21Export: true,
    teamSeatsEnabled: true,
    enterpriseAuditTrail: false,
  }),
  agency: Object.freeze({
    seats: 15,
    maxUrlsPerCall: PRO_MAX_URLS,
    fullDuplicateLocators: true,
    whiteLabelHtmlExport: true,
    whiteLabelPdfExport: true,
    sarif21Export: true,
    teamSeatsEnabled: true,
    enterpriseAuditTrail: false,
  }),
  enterprise: Object.freeze({
    seats: 50,
    maxUrlsPerCall: ENTERPRISE_MAX_URLS,
    fullDuplicateLocators: true,
    whiteLabelHtmlExport: true,
    whiteLabelPdfExport: true,
    sarif21Export: true,
    teamSeatsEnabled: true,
    enterpriseAuditTrail: true,
  }),
});

export function buildProCheckoutLinks({ tool = TOOL_SLUG, issues = 0 } = {}) {
  const slug = encodeURIComponent(String(tool || TOOL_SLUG).trim());
  const issueCount = Number.isInteger(issues) && issues > 0 ? issues : 0;
  const issueParam = issueCount > 0 ? `&issues=${issueCount}` : '';
  return {
    proKey29: `https://eaafixpack.com/?source=npm&tool=${slug}&plan=pro_key_29${issueParam}`,
    teamAnnual99: `https://eaafixpack.com/?source=npm&tool=${slug}&plan=pro-annual-99${issueParam}`,
    agency290Invoice: `https://eaafixpack.com/?source=npm&tool=${slug}&plan=agency_290&invoice=1${issueParam}#request`,
    enterprise590: `https://eaafixpack.com/?source=npm&tool=${slug}&plan=agency&invoice=1${issueParam}#request`,
    directLavaProKey29: 'https://app.lava.top/products/063416d3-6ac0-4e03-95a4-da4f549d7c0c?currency=EUR&language=en',
    directLavaAgency290: 'https://app.lava.top/products/a9f11b46-976e-4b81-9e6d-beeff7492faf?currency=EUR&language=en',
    directLavaEnterprise590: 'https://app.lava.top/products/3a2131be-9d62-4b68-8438-37de03adea63?currency=EUR&language=en',
    agencyPortal: 'https://eaafixpack.com/agency-whitelabel-eaa.html?source=npm&tool=mcp-storefront-compliance',
  };
}

function fromBase64Url(str) {
  const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

function normalizeLicenseToken(token) {
  const stripped = String(token || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!stripped) return '';
  const intact = /EFP1\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{86}(?![A-Za-z0-9_-])/.exec(stripped);
  if (intact) return intact[0];
  if (!/\s/.test(stripped) && /^EFP1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(stripped)) return stripped;
  const collapsed = stripped.replace(/^["'`<\u201c\u201d\u2018\u2019]+|["'`>\u201c\u201d\u2018\u2019]+$/g, '').replace(/\s+/g, '');
  const embedded = /EFP1\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{86}/.exec(collapsed);
  return embedded ? embedded[0] : collapsed;
}

function normalizeHost(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (/^https?:\/\//i.test(str)) {
    try {
      return new URL(str).hostname.toLowerCase();
    } catch {
      return '';
    }
  }
  return str.replace(/:\d+$/, '').toLowerCase();
}

export function matchesDomainPattern(host, pattern) {
  const cleanHost = normalizeHost(host).replace(/\.$/, '');
  const cleanPat = String(pattern || '').trim().toLowerCase().replace(/\.$/, '');
  if (!cleanHost || !cleanPat) return false;
  if (cleanPat === '*') return true;
  if (cleanPat.startsWith('*.')) {
    const suffix = cleanPat.slice(2);
    return Boolean(suffix) && (cleanHost === suffix || cleanHost.endsWith('.' + suffix));
  }
  return cleanHost === cleanPat;
}

export function verifyLicenseKey(token, options = {}) {
  const raw = normalizeLicenseToken(token);
  if (!raw) return { valid: false, reason: 'missing', payload: null };

  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'EFP1' || !parts[1] || !parts[2]) {
    return { valid: false, reason: 'invalid_format', payload: null };
  }

  try {
    const pubKey = createPublicKey({
      key: Buffer.from(options.publicKeySpkiB64 || DEFAULT_PUBLIC_KEY_SPKI_B64, 'base64'),
      format: 'der',
      type: 'spki',
    });
    const sigBuf = fromBase64Url(parts[2]);
    if (sigBuf.length !== 64) return { valid: false, reason: 'invalid_signature_length', payload: null };

    const ok = verify(null, Buffer.from(`EFP1.${parts[1]}`, 'utf8'), pubKey, sigBuf);
    if (!ok) return { valid: false, reason: 'invalid_signature', payload: null };

    const payload = JSON.parse(fromBase64Url(parts[1]).toString('utf8'));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { valid: false, reason: 'invalid_payload', payload: null };
    }

    const tier = String(payload.tier || '').toLowerCase();
    if (!VALID_TIERS.has(tier)) return { valid: false, reason: 'invalid_tier', payload: null };

    const now = options.now !== undefined ? options.now : Date.now();
    if (typeof now !== 'number' || !Number.isFinite(now)) {
      return { valid: false, reason: 'invalid_clock', payload: { ...payload, tier } };
    }
    if (typeof payload.nbf === 'number' && payload.nbf * 1000 > now) {
      return { valid: false, reason: 'not_yet_valid', payload: { ...payload, tier } };
    }
    if (typeof payload.exp === 'number' && payload.exp * 1000 < now) {
      return { valid: false, reason: 'expired', payload: { ...payload, tier } };
    }

    if (Array.isArray(payload.domains) && payload.domains.length > 0 && options.domain) {
      const host = normalizeHost(options.domain);
      if (!host || !payload.domains.some((pat) => matchesDomainPattern(host, pat))) {
        return { valid: false, reason: 'domain_not_allowed', payload: { ...payload, tier } };
      }
    }

    return { valid: true, reason: 'ok', payload: { ...payload, tier } };
  } catch {
    return { valid: false, reason: 'verification_error', payload: null };
  }
}

export function describeLicense(token, options = {}) {
  const check = verifyLicenseKey(token, options);
  const valid = check.valid;
  const tier = valid ? check.payload.tier : 'community';
  const baseCaps = TIER_ENTITLEMENTS[tier] || TIER_ENTITLEMENTS.community;
  const seats = valid && Number.isInteger(check.payload?.seats) && check.payload.seats > 0
    ? check.payload.seats
    : baseCaps.seats;
  const expiredAt = check.reason === 'expired' && typeof check.payload?.exp === 'number'
    ? new Date(check.payload.exp * 1000).toISOString()
    : null;
  const domains = valid && Array.isArray(check.payload?.domains) ? check.payload.domains.map(String) : [];

  return {
    valid,
    reason: check.reason,
    tier,
    holder: check.payload?.org ? String(check.payload.org) : null,
    orderRef: check.payload?.order ? String(check.payload.order) : null,
    seats,
    maxDomains: valid && Number.isInteger(check.payload?.maxDomains) && check.payload.maxDomains > 0
      ? check.payload.maxDomains
      : null,
    ...(domains.length ? { domains } : {}),
    expiresAt: valid && typeof check.payload.exp === 'number'
      ? new Date(check.payload.exp * 1000).toISOString()
      : (valid ? 'perpetual' : null),
    ...(expiredAt ? { expiredAt, renewalUrl: 'https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro-annual-99' } : {}),
    capabilities: {
      ...baseCaps,
      seats,
      teamSeatsEnabled: valid ? (baseCaps.teamSeatsEnabled || seats > 1) : false,
    },
  };
}

function recommendTierForSeats(seatsRequested, feature) {
  if (seatsRequested > 15 || feature === 'enterprise_batch') return 'enterprise';
  if (seatsRequested > 5 || feature === 'white_label') return 'agency';
  if (seatsRequested > 1 || feature === 'team_seats') return 'team';
  return 'solo';
}

export function evaluateProGate(request = {}, options = {}) {
  const feature = String(request.feature || 'pro_mcp').trim();
  const seatsRequested = request.requestedSeats !== undefined ? Number(request.requestedSeats) : 1;
  if (!Number.isInteger(seatsRequested) || seatsRequested < 1 || seatsRequested > 500) {
    throw new Error('teamSeats must be an integer between 1 and 500.');
  }

  const issueCount = Number.isInteger(request.issues) && request.issues > 0 ? request.issues : 0;
  const links = buildProCheckoutLinks({ tool: TOOL_SLUG, issues: issueCount });
  const explicitLicensed = request.licensed === true && !request.licenseKey;
  const info = explicitLicensed
    ? {
        valid: true,
        reason: 'ok',
        tier: 'pro',
        holder: null,
        seats: TIER_ENTITLEMENTS.pro.seats,
        capabilities: TIER_ENTITLEMENTS.pro,
      }
    : describeLicense(request.licenseKey || '', {
        publicKeySpkiB64: request.publicKeySpkiB64 || options.publicKeySpkiB64,
        domain: request.targetDomain,
        now: options.now,
      });

  const base = {
    feature,
    tier: info.tier,
    holder: info.holder,
    seatsAllowed: info.seats,
    seatsRequested,
    maxUrlsPerCall: info.capabilities.maxUrlsPerCall,
    ciSarifUnlocked: Boolean(info.valid && info.capabilities.sarif21Export),
    whiteLabelPdfUnlocked: Boolean(info.valid && info.capabilities.whiteLabelPdfExport),
    whiteLabelHtmlUnlocked: Boolean(info.valid && info.capabilities.whiteLabelHtmlExport),
    teamSeatsUnlocked: Boolean(info.valid && info.capabilities.teamSeatsEnabled),
    enterpriseAuditTrail: Boolean(info.valid && info.capabilities.enterpriseAuditTrail),
  };

  if (info.reason === 'domain_not_allowed') {
    return {
      ...base,
      allowed: false,
      reason: 'domain_not_allowed',
      recommendedTier: 'agency',
      upgradeUrl: links.agency290Invoice,
      invoiceUrl: links.agency290Invoice,
      message: `EFP1 license key is not authorized for domain "${request.targetDomain}". Upgrade to an unrestricted Agency (€290) or Enterprise (€590) key: ${links.agency290Invoice}`,
    };
  }

  const requiresLicense = ['batch', 'sarif', 'html', 'pdf', 'white_label', 'team_seats', 'pro_mcp'].includes(feature)
    || seatsRequested > 1
    || Number(request.requestedUrls || 0) > FREE_MAX_URLS;

  if (!info.valid && requiresLicense) {
    const rec = recommendTierForSeats(seatsRequested, feature);
    const upgradeUrl = rec === 'enterprise'
      ? links.enterprise590
      : rec === 'agency'
        ? links.agency290Invoice
        : rec === 'team'
          ? links.teamAnnual99
          : links.proKey29;
    return {
      ...base,
      allowed: false,
      reason: info.reason === 'expired' ? 'expired_license' : (info.reason === 'missing' ? 'missing_license' : 'invalid_license'),
      recommendedTier: rec,
      upgradeUrl,
      invoiceUrl: links.agency290Invoice,
      message: `MCP feature "${feature}" requires a valid signed EFP1 Pro key (${info.reason}). Unlock €29 Solo (${links.proKey29}) · €99/yr Team (${links.teamAnnual99}) · €290 Agency Invoice (${links.agency290Invoice}) · €590 Enterprise (${links.enterprise590}).`,
    };
  }

  if (seatsRequested > info.seats) {
    const rec = recommendTierForSeats(seatsRequested, feature);
    const upgradeUrl = rec === 'enterprise' ? links.enterprise590 : (rec === 'agency' ? links.agency290Invoice : links.teamAnnual99);
    return {
      ...base,
      allowed: false,
      reason: 'seat_limit_exceeded',
      recommendedTier: rec,
      upgradeUrl,
      invoiceUrl: links.agency290Invoice,
      message: `Requested ${seatsRequested} team seat(s), but your ${info.tier} EFP1 key allows ${info.seats} seat(s). Upgrade to €99/yr Team (${links.teamAnnual99}), €290 Agency Invoice (${links.agency290Invoice}), or €590 Enterprise (${links.enterprise590}).`,
    };
  }

  if (Number(request.requestedUrls || 0) > info.capabilities.maxUrlsPerCall) {
    return {
      ...base,
      allowed: false,
      reason: 'batch_limit_exceeded',
      recommendedTier: 'enterprise',
      upgradeUrl: links.enterprise590,
      invoiceUrl: links.agency290Invoice,
      message: `Pro MCP batch limit for tier "${info.tier}" is ${info.capabilities.maxUrlsPerCall} URLs per call (received ${request.requestedUrls}). Upgrade to €590 Enterprise (up to ${ENTERPRISE_MAX_URLS} URLs): ${links.enterprise590}`,
    };
  }

  return {
    ...base,
    allowed: true,
    reason: 'ok',
    recommendedTier: null,
    upgradeUrl: null,
    invoiceUrl: null,
    message: `EFP1 ${info.tier} license verified (${info.seats} seat(s), up to ${info.capabilities.maxUrlsPerCall} URLs).`,
  };
}
