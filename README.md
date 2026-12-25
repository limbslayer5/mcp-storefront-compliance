# mcp-storefront-compliance

Zero-dependency **Model Context Protocol (MCP)** stdio server for **Cursor, Claude Desktop, Windsurf, and VS Code**. Give your AI coding agent 10-second storefront compliance diagnostics across **WCAG 2.2 AA / EAA**, **GDPR & Google Consent Mode v2**, **Core Web Vitals & AI SEO**, and **152-FZ cross-border compliance**.

- **Zero runtime dependencies** (Node.js 20+, pure standard library, MIT license)
- **Built-in SSRF protection** (blocks localhost, private IPv4/IPv6, cloud metadata `169.254.169.254`, DNS rebinding, unsafe redirects)
- **Offline HTML mode** (audit local templates before deploy with zero network requests)

---

## 10-Second Setup

### Cursor (`.cursor/mcp.json`)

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

---

## Available MCP Tools

Each call accepts either a single public `url` (`http://` or `https://`) or raw `html` markup, plus an optional `timeoutMs` (1000–30000).

| Tool | Standards Covered | Key Signals Checked |
|---|---|---|
| `audit_wcag_eaa` | WCAG 2.2 AA · EAA Directive (EU) 2019/882 · EN 301 549 | `<html lang>`, `<title>`, viewport zoom locks, missing `alt`, unnamed buttons/links, unlabeled inputs, non-semantic clickable elements, positive `tabindex`, `:focus` outline removal, `<main>` landmark, skip link, EAA Annex V Accessibility Statement |
| `audit_gdpr_consent` | GDPR Art. 6/7 · ePrivacy Art. 5(3) · Google Consent Mode v2 · EU AI Act Art. 50 | External Google Fonts IP leaks, third-party CDNs, pre-consent GA4/GTM/Meta/TikTok/Hotjar/Clarity trackers, 4-signal Consent Mode v2 default-denied check, `wait_for_update`, undisclosed AI chatbots & synthetic media |
| `audit_cwv_ai_seo` | Core Web Vitals (LCP / CLS / TTFB) · AI Search & Technical SEO | Render-blocking `<script>` in `<head>`, `<img>` missing `width`/`height`, lazy-loaded hero image, `@font-face` missing `font-display: swap`, >250 KB HTML payload, >800 ms TTFB, meta description, canonical, Open Graph, JSON-LD Schema.org, `robots noindex`, `<h1>` structure |
| `audit_rkn_152fz` | Federal Law 152-FZ · 156-FZ · 23-FZ · 420-FZ | Cross-border analytics/GTM/fonts/CAPTCHAs/video/maps/CDNs/chat widgets, foreign form handlers, public privacy policy anchor, separate unchecked required personal-data consent checkbox (156-FZ), cookie transparency notice |

### Example Prompts in Cursor / Claude / VS Code

- *"Run `audit_wcag_eaa` on `https://example-shop.com` and summarize all critical accessibility blockers."*
- *"Use `audit_gdpr_consent` on my local `checkout.html` to verify Google Consent Mode v2 denied defaults before deploy."*
- *"Run `audit_cwv_ai_seo` on `https://example-shop.com` and list LCP, CLS, and JSON-LD issues."*

---

## Free Tier Boundary vs. Pro Fix-Packs & Agency Deliverables

| Capability | Free MCP Server (MIT) | Pro Fix-Packs & Agency Deliverables (`eaafixpack.com`) |
|---|---|---|
| Scope per check | **1 URL per call** (static HTML diagnostic preview) | **Multi-URL / full-storefront real-browser audit & CI/n8n monitoring** |
| Output detail | Score, severity counts & **1 representative locator per rule** (no code patches) | **48h merge-ready `.patch` Fix-Packs** verified on Shopify, WooCommerce, Magento, Next.js & custom storefronts |
| Client & legal deliverables | Raw JSON in your IDE (not a legal VPAT / EAA Annex V package) | **Legal EAA Annex V / VPAT documentation & signed White-Label Agency PDF/HTML reports** (zero vendor branding) |

### Upgrade Direct Checkout (Visa / Mastercard / Apple Pay via Lava.top · Zero Auto-Renew)

- **[1-Page Quick Fix Pack — €29](https://app.lava.top/products/91680051-ff8e-4fc9-80cd-661042fdad23?currency=EUR&language=en)** — 24h fix for 1 critical page + PDF Evidence Card (**100% credited** toward Core/Agency within 14 days)
- **[Core EAA / WCAG 2.2 AA Fix Pack — €290](https://app.lava.top/products/a9f11b46-976e-4b81-9e6d-beeff7492faf?currency=EUR&language=en)** — 48h merge-ready WCAG 2.2 AA & EAA storefront fixes ([details](https://eaafixpack.com/#pricing?utm_source=npm&utm_medium=mcp-readme))
- **[GDPR & Google Consent Mode v2 Fix Pack — €490](https://app.lava.top/products/d770d8f3-6fc2-4deb-a34b-ef48827df582?currency=EUR&language=en)** — Self-hosted fonts, pre-consent tracker gating & 4-signal EEA/UK Consent Mode v2 ([details](https://eaafixpack.com/gdpr/?utm_source=npm&utm_medium=mcp-readme))
- **[Core Web Vitals & EU AI Act Speed Fix Pack — €490](https://app.lava.top/products/d737d399-8d9e-4034-8a2d-4de192fadc0b?currency=EUR&language=en)** — LCP/CLS/TTFB optimization + EU AI Act Art. 50 compliance ([details](https://eaafixpack.com/ai-speed/?utm_source=npm&utm_medium=mcp-readme))
- **[Agency White-Label + CI Shield Pack — €590](https://app.lava.top/products/3a2131be-9d62-4b68-8438-37de03adea63?currency=EUR&language=en)** — White-Label PDF/HTML client reports, multi-store CI & n8n monitoring ([partner page](https://eaafixpack.com/agency-whitelabel-eaa.html?utm_source=npm&utm_medium=mcp-readme))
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
