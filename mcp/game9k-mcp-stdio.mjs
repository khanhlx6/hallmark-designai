#!/usr/bin/env node
/**
 * Game9K Themes MCP stdio bridge & standalone server.
 * Speaks newline-delimited JSON-RPC 2.0 over stdin/stdout (MCP stdio transport)
 * and forwards requests to the Game9K Streamable HTTP MCP server
 * (defaults to https://game9k-theme.vercel.app/mcp, override via GAME9K_MCP_URL).
 */
import readline from 'node:readline';

const ENDPOINT = process.env.GAME9K_MCP_URL || 'https://game9k-theme.vercel.app/mcp';

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false,
});

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    send({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error' },
    });
    return;
  }

  const isNotification =
    !Array.isArray(msg) &&
    (msg.id === undefined || String(msg.method || '').startsWith('notifications/'));

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(msg),
    });

    if (isNotification || res.status === 202) return;

    const reply = await res.json();
    send(reply);
  } catch (err) {
    if (isNotification) return;
    send({
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: {
        code: -32000,
        message: `Failed to reach Game9K MCP server at ${ENDPOINT}: ${err instanceof Error ? err.message : String(err)}`,
      },
    });
  }
});
