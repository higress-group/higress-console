// The JSON examples and installer commands share this configuration.
export function buildMcpClientConfig(
  gatewayUrl: string,
  name: string | null,
  type: 'http' | 'sse',
  database: boolean,
  credentialsConfigured = false,
): string {
  if (!gatewayUrl || !name || (database && (!credentialsConfigured || !gatewayUrl.startsWith('https://')))) {
    return '';
  }
  return JSON.stringify({
    mcpServers: {
      [name]: {
        url: `${gatewayUrl}/mcp-servers/${name}${type === 'sse' ? '/sse' : ''}`,
        type,
        ...(database && { headers: { Authorization: 'Basic <base64(MCP_USERNAME:MCP_PASSWORD)>' } }),
      },
    },
  }, null, 2);
}
