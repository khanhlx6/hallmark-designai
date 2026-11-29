import {
  getMcpDiscoveryPayload,
  handleMcpHttpRequest,
  MCP_CORS_HEADERS,
} from '@/lib/mcp/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  return handleMcpHttpRequest(req);
}

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  return Response.json(getMcpDiscoveryPayload(origin), {
    status: 200,
    headers: MCP_CORS_HEADERS,
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: MCP_CORS_HEADERS,
  });
}

export async function DELETE() {
  return new Response(null, {
    status: 405,
    headers: { ...MCP_CORS_HEADERS, Allow: 'GET, POST, OPTIONS' },
  });
}
