# mcp-storefront-compliance

Zero-dependency **Model Context Protocol (MCP)** stdio server for **Cursor, Claude Desktop, Windsurf, and VS Code**. Give your coding agent 10-second storefront diagnostics across **WCAG 2.2 AA / EAA**, **GDPR & Google Consent Mode v2**, **Core Web Vitals & AI SEO**, and **cross-border 152-FZ compliance** — with Pro **multi-domain batches (up to 25 URLs)**, **CI/CD SARIF 2.1.0**, and **zero-leak White-Label HTML/PDF reports**.

- **Zero runtime dependencies** (Node.js 20+, pure standard library, MIT license)
- **Built-in SSRF protection** (blocks localhost, private IPv4/IPv6, cloud metadata `169.254.169.254`, DNS rebinding, unsafe redirects)
- **Offline HTML mode** (audit local templates before deploy with zero network requests)
- **Offline cryptographic `EFP1` license unlock** (`EAA_LICENSE_KEY` or per-call `licenseKey`)

> **Unlock 25-URL Pro (50 Enterprise) MCP batches, team seats, full duplicate locators, SARIF 2.1.0 & zero-leak White-Label HTML/PDF (`EFP1` offline key, zero auto-renew):**
> **[€29 Solo Pro Key (100% credited within 14d · 14d refund)](https://app.lava.top/products/063416d3-6ac0-4e03-95a4-da4f549d7c0c?currency=EUR&language=en)** ([compare €29 Solo / €99yr Team / €290 Agency](https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro_key_29)) · **[€99/yr Team Pro Annual (5 seats · MCP + CLI + n8n + VS Code)](https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=pro-annual-99)** · **[€290 Agency / Core + B2B Invoice (15 seats)](https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&plan=agency_290&invoice=1#request)** · **[€590 Enterprise White-Label + CI Shield (50 seats)](https://app.lava.top/products/3a2131be-9d62-4b68-8438-37de03adea63?currency=EUR&language=en)** · [Agency Portal](https://eaafixpack.com/agency-whitelabel-eaa.html?source=npm&tool=mcp-storefront-compliance) (async email only, no calls).

---

## 10-Second Setup

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "storefront-compliance": {
      "command": "npx",
      "args": ["-y", "mcp-storefront-compliance"],
      "env": {
        "EAA_LICENSE_KEY": ""
      }
    }
  }
}
```

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "storefront-compliance": {
      "command": "npx",
      "args": ["-y", "mcp-storefront-compliance"]
    }
  }
}
```

### Windsurf (`~/.codeium/windsurf/mcp_config.json`)

```json
{
  "mcpServers": {
    "storefront-compliance": {
      "command": "npx",
      "args": ["-y", "mcp-storefront-compliance"]
    }
  }
}
```

### VS Code (`.vscode/mcp.json`)

```json
{
  "servers": {
    "storefront-compliance": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "mcp-storefront-compliance"]
    }
  }
}
```

Verify a signed Pro/Agency key offline from your terminal at any time:

```bash
npx -y mcp-storefront-compliance --verify-license "$EAA_LICENSE_KEY"
```

---

## Real Sample Output (`audit_wcag_eaa`)

```json
{
  "tool": "audit_wcag_eaa",
  "target": "https://example-shop.com/checkout",
  "diagnosticScope": "single_url_static_preview",
  "score": 52,
  "grade": "D",
  "passed": false,
  "totalIssues": 5,
  "uniqueRulesTriggered": 3,
  "omittedDuplicateInstances": 2,
  "counts": { "critical": 3, "serious": 0, "moderate": 0, "minor": 0 },
  "riskSummary": {
    "riskLevel": "critical",
    "score": 52,
    "grade": "D",
    "headline": "CRITICAL RISK (52/100, Grade D) — 5 finding(s): 3 critical, 0 serious, 0 moderate, 0 minor.",
    "regulatoryScope": "EU European Accessibility Act (Directive (EU) 2019/882) & WCAG 2.2 AA storefront compliance",
    "topBlockers": [
      "wcag-img-alt [critical] @ L14",
      "wcag-button-name [critical] @ L22",
      "wcag-form-label [critical] @ L31"
    ]
  },
  "issues": [
    {
      "ruleId": "wcag-img-alt",
      "severity": "critical",
      "standard": "WCAG 2.2 AA · 1.1.1",
      "message": "Image element is missing an alt attribute.",
      "locator": "img#hero-img[src=\"/hero.jpg\"]",
      "line": 14
    }
  ]
}
```

---

## Available MCP Tools

Each tool accepts either a single public `url`, raw `html`, or (with a signed `EFP1` license key) `urls` (up to 25 public URLs), `outputFormat: "json" | "html" | "sarif"`, `whiteLabel: true`, `brandName`, and `agencyContact`.

| Tool | Standards Covered | Key Signals Checked |
|---|---|---|
| `audit_wcag_eaa` | WCAG 2.2 AA · EAA Directive (EU) 2019/882 · EN 301 549 | `<html lang>`, `<title>`, viewport zoom locks, missing `alt`, unnamed buttons/links, unlabeled inputs, non-semantic clickable elements, positive `tabindex`, `:focus` outline removal, `<main>` landmark, skip link, EAA Annex V Accessibility Statement |
| `audit_gdpr_consent` | GDPR Art. 6/7 · ePrivacy Art. 5(3) · Google Consent Mode v2 · EU AI Act Art. 50 | External Google Fonts IP leaks, third-party CDNs, pre-consent GA4/GTM/Meta/TikTok/Hotjar/Clarity trackers, 4-signal Consent Mode v2 default-denied check, `wait_for_update`, undisclosed AI chatbots & synthetic media |
| `audit_cwv_ai_seo` | Core Web Vitals (LCP / CLS / TTFB) · AI Search & Technical SEO | Render-blocking `<script>` in `<head>`, `<img>` missing `width`/`height`, lazy-loaded hero image, `@font-face` missing `font-display: swap`, >250 KB HTML payload, >800 ms TTFB, meta description, canonical, Open Graph, JSON-LD Schema.org, `robots noindex`, `<h1>` structure |
| `audit_rkn_152fz` | Federal Law 152-FZ · 156-FZ · 23-FZ · 420-FZ | Cross-border analytics/GTM/fonts/CAPTCHAs/video/maps/CDNs/chat widgets, foreign form handlers, public privacy policy anchor, separate unchecked required personal-data consent checkbox (156-FZ), cookie transparency notice |

### Example Prompts in Cursor / Claude / VS Code

- *"Run `audit_wcag_eaa` on `https://example-shop.com` and summarize all critical accessibility blockers."*
- *"Use `audit_gdpr_consent` on my local `checkout.html` to verify Google Consent Mode v2 denied defaults before deploy."*
- *"With `EAA_LICENSE_KEY`, run `audit_wcag_eaa` across `urls: [home, category, product, cart, checkout]` and return a White-Label HTML report for North Digital GmbH."*
- *"Run `audit_cwv_ai_seo` with `outputFormat: "sarif"` so I can upload findings to GitHub Code Scanning."*

---

## Community Free Tier vs. Pro (`EFP1`) & 48h Fix-Packs

| Capability | Free Community MCP (MIT) | Pro `EFP1` Key & 48h Fix-Packs (`eaafixpack.com`) |
|---|---|---|
| Scope per call | **1 URL** static preview | **Multi-domain batch up to 25 URLs** per call |
| Finding detail | Score, risk summary & **1 representative locator per rule** | **All duplicate finding instances** across every page |
| Export formats | JSON only | **CI/CD SARIF 2.1.0 + Print-Ready Zero-Leak White-Label HTML/PDF** |
| Remediation & legal docs | Diagnostic only (not a VPAT / Annex V pack) | **48h merge-ready `.patch` files** (Shopify / Woo / Magento / Next.js) + **legal EAA Annex V / VPAT deliverables** |

### Transparent Direct Checkout (Visa / Mastercard / Apple Pay via Lava.top · Zero Auto-Renew)

- **[Pro Key (`EFP1` Offline License) — €29](https://app.lava.top/products/063416d3-6ac0-4e03-95a4-da4f549d7c0c?currency=EUR&language=en)** — Unlocks 25-URL MCP batches, full duplicate locators, SARIF 2.1.0 & White-Label HTML across CLI, MCP, n8n & VS Code (**100% credited** toward Annual or Agency within 14 days)
- **[Pro Annual Pass (`EFP1` 12-Month DevTools License) — €99/yr](https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&utm_source=npm&utm_medium=mcp-readme&plan=pro-annual-99)** — Full-year offline `EFP1` license covering CLI (100 pages), MCP (25 URLs), n8n (50 URLs) & VS Code White-Label exports
- **[Agency / Core Pack + `EFP1` License Key — €290](https://app.lava.top/products/a9f11b46-976e-4b81-9e6d-beeff7492faf?currency=EUR&language=en)** — Multi-client Agency `EFP1` key + 48h 5-template `.patch` fixes & EAA Annex V ([details](https://eaafixpack.com/?source=npm&tool=mcp-storefront-compliance&utm_source=npm&utm_medium=mcp-readme&plan=agency_290))
- **[Agency White-Label + CI Shield Pack + Agency `EFP1` Key — €590](https://app.lava.top/products/3a2131be-9d62-4b68-8438-37de03adea63?currency=EUR&language=en)** — Zero-leak White-Label client HTML/PDF reports, multi-domain batch & CI/n8n workflows ([partner page](https://eaafixpack.com/agency-whitelabel-eaa.html?utm_source=npm&utm_medium=mcp-readme))
- **Optional Domain 48h Storefront Packs:** [GDPR & Google Consent Mode v2 — €490](https://app.lava.top/products/d770d8f3-6fc2-4deb-a34b-ef48827df582?currency=EUR&language=en) ([details](https://eaafixpack.com/gdpr/?utm_source=npm&utm_medium=mcp-readme)) · [Core Web Vitals & EU AI Act Speed — €490](https://app.lava.top/products/d737d399-8d9e-4034-8a2d-4de192fadc0b?currency=EUR&language=en) ([details](https://eaafixpack.com/ai-speed/?utm_source=npm&utm_medium=mcp-readme))
- **B2B SEPA/ACH VAT Invoice:** available via EasyStaff on request
- **Portal & Unbranded Agency Preview:** [https://eaafixpack.com/](https://eaafixpack.com/?utm_source=npm&utm_medium=mcp-readme) · [https://eaafixpack.com/agency-preview.html](https://eaafixpack.com/agency-preview.html?utm_source=npm&utm_medium=mcp-readme)
- **Async email support (100% text, no meetings):** `alexey@eaafixpack.com`

## Companion Free Tools (MIT · 100% Local)

- **5-Language Browser Extensions (EN / DE / ES / FR / PT · 1-click live storefront audit):**
  - Chrome Web Store (LIVE): [Storefront Accessibility & Consent Audit](https://chromewebstore.google.com/detail/storefront-accessibility/cpdkojcafnmibliebhbfcjlcaolegonm) · [Consent Mode v2 & GDPR Cookie Auditor](https://chromewebstore.google.com/detail/consent-mode-v2-gdpr-cook/dcceoelnehhgnpponbojimgfcclgadpk)
  - Firefox Add-ons / AMO (LIVE): [Storefront Accessibility & Consent Audit](https://addons.mozilla.org/en-US/firefox/addon/storefront-accessibility-audit/)
- **VS Code / Cursor / Open VSX Pre-Deploy Linter:** [`eaafixpack.compliance-guard` on Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=eaafixpack.compliance-guard) · [Open VSX](https://open-vsx.org/extension/eaafixpack/compliance-guard) (HTML, JSX, TSX, Vue, Liquid & Twig Quick-Fixes)
- **CI/CD GitHub Action & CLI:** [`eaa-wcag-action` on npm](https://www.npmjs.com/package/eaa-wcag-action)
- **n8n Agency Workflow Node:** [`n8n-nodes-compliance-audit` on npm](https://www.npmjs.com/package/n8n-nodes-compliance-audit)

## License

MIT — see [LICENSE](./LICENSE).
