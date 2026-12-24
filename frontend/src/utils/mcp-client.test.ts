import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMcpClientConfig } from './mcp-client.ts';

/* eslint-disable @iceworks/best-practices/no-http-url -- Exercise the HTTP cases that must not emit credentials. */
test('only HTTPS database clients get a Basic template for JSON and installer commands', () => {
  for (const type of ['http', 'sse'] as const) {
    for (const url of ['http://db.example.com', 'http://<higress-gateway-ip>', '']) {
      assert.equal(buildMcpClientConfig(url, 'inventory', type, true, true), '');
    }
    const client = JSON.parse(buildMcpClientConfig('https://db.example.com', 'inventory', type, true, true))
      .mcpServers.inventory;
    assert.equal(client.headers.Authorization, 'Basic <base64(MCP_USERNAME:MCP_PASSWORD)>');
    assert.equal(client.url, `https://db.example.com/mcp-servers/inventory${type === 'sse' ? '/sse' : ''}`);
    assert.equal(client.type, type);
  }
});

test('non-database HTTP clients retain their existing URL and have no Basic header', () => {
  const client = JSON.parse(buildMcpClientConfig('http://api.example.com', 'proxy', 'http', false));
  assert.deepEqual(client.mcpServers.proxy, { url: 'http://api.example.com/mcp-servers/proxy', type: 'http' });
});

test('unconfigured database clients get no template or installation command even on HTTPS', () => {
  for (const type of ['http', 'sse'] as const) {
    assert.equal(buildMcpClientConfig('https://db.example.com', 'legacy', type, true, false), '');
    assert.equal(buildMcpClientConfig('https://db.example.com', 'legacy', type, true), '');
  }
});
