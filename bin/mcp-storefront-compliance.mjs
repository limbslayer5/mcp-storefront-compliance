#!/usr/bin/env node
import { McpStorefrontServer, SERVER_INFO, TOOL_DEFINITIONS, attachStdioTransport, describeLicense, evaluateProGate } from '../src/server.mjs';
import { LAVA_LINKS, STOREFRONT_URLS } from '../src/paywall.mjs';

const args = process.argv.slice(2);

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write(`${SERVER_INFO.name} ${SERVER_INFO.version}\n`);
  process.exit(0);
}

const verifyIdx = args.indexOf('--verify-license');
if (verifyIdx !== -1) {
  const token = (args[verifyIdx + 1] && !args[verifyIdx + 1].startsWith('--'))
    ? args[verifyIdx + 1]
    : (process.env.EAA_LICENSE_KEY || '');
  const info = describeLicense(token);
  const gate = evaluateProGate({ feature: 'pro_mcp', licenseKey: token });
  const payload = {
    ...info,
    gateCheck: gate,
    ...(info.valid
      ? {}
      : {
          unlockUrl: STOREFRONT_URLS.agencyWhiteLabel,
          checkoutUrls: {
            proKey29: STOREFRONT_URLS.solo29,
            teamAnnual99: STOREFRONT_URLS.proAnnual99,
            agency290Invoice: STOREFRONT_URLS.agency290Invoice,
            enterprise590: STOREFRONT_URLS.enterprise590Invoice,
          },
          directCheckoutLavaTop: {
            proKeyEur29: LAVA_LINKS.proKey29,
            proAnnualEur99: STOREFRONT_URLS.proAnnual99,
            agencyCoreEur290: LAVA_LINKS.eaaCore290,
            agencyWhiteLabelEur590: LAVA_LINKS.agencyWhiteLabel590,
          },
        }),
  };
  process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
  process.exit(info.valid ? 0 : 2);
}

if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(
    [
      `${SERVER_INFO.name} v${SERVER_INFO.version} — Zero-dependency Storefront Compliance MCP Server`,
      '',
      'Usage:',
      '  npx -y mcp-storefront-compliance                  Start MCP JSON-RPC 2.0 stdio server',
      '  mcp-storefront-compliance --verify-license [key]  Validate EFP1 Pro/Agency license key (or EAA_LICENSE_KEY)',
      '  mcp-storefront-compliance --list-tools            Print available MCP tools as JSON',
      '  mcp-storefront-compliance --version               Print version',
      '',
      'Tools:',
      ...TOOL_DEFINITIONS.map((t) => `  - ${t.name}: ${t.description}`),
      '',
      'Pro Unlock (set env EAA_LICENSE_KEY or pass licenseKey):',
      '  - Multi-domain batch audits (urls: [...] up to 25 URLs per call)',
      '  - Full un-truncated instance locators across all matched rules',
      '  - Zero-leak White-Label Agency HTML/PDF & CI/CD SARIF 2.1.0 exports',
      `  - €29 Pro Key (EFP1 · 100% credit): ${LAVA_LINKS.proKey29}`,
      `  - €99/yr Pro Annual (EFP1): ${STOREFRONT_URLS.proAnnual99}`,
      `  - €290 Agency / Core + EFP1 Key · €590 White-Label CI: ${STOREFRONT_URLS.agencyWhiteLabel}`,
    ].join('\n') + '\n'
  );
  process.exit(0);
}

if (args.includes('--list-tools')) {
  process.stdout.write(JSON.stringify(TOOL_DEFINITIONS, null, 2) + '\n');
  process.exit(0);
}

const server = new McpStorefrontServer();
attachStdioTransport(server, process.stdin, process.stdout);
