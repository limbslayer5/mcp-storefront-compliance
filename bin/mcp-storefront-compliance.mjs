#!/usr/bin/env node
import { McpStorefrontServer, SERVER_INFO, TOOL_DEFINITIONS, attachStdioTransport } from '../src/server.mjs';

const args = process.argv.slice(2);

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write(`${SERVER_INFO.name} ${SERVER_INFO.version}\n`);
  process.exit(0);
}

if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(
    [
      `${SERVER_INFO.name} v${SERVER_INFO.version} — Zero-dependency Storefront Compliance MCP Server`,
      '',
      'Usage:',
      '  npx -y mcp-storefront-compliance          Start MCP JSON-RPC 2.0 stdio server',
      '  mcp-storefront-compliance --version       Print version',
      '  mcp-storefront-compliance --list-tools    Print available MCP tools as JSON',
      '',
      'Tools:',
      ...TOOL_DEFINITIONS.map((t) => `  - ${t.name}: ${t.description}`),
      '',
      'Docs & 48h Merge-Ready Fix-Packs: https://eaafixpack.com/',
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
