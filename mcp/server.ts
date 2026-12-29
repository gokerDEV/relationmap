#!/usr/bin/env bun
/**
 * Zero-dependency MCP Server for RelationMap (Timeline & Relationship Notation -> SVG).
 * Supports both stdio transport and reusable JSON-RPC handling via `handleMcpRequest`.
 */

import {
  RELATIONMAP_MCP_SPEC,
  parseAndRenderRelationMapSvg,
  parseRelationMap,
  queryRelationMapTimeline,
} from "../src/core";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const MCP_SERVER_INFO = {
  name: "@goker/relationmap-mcp",
  version: "1.0.0",
} as const;

export const MCP_TOOLS = [
  {
    name: "get_relationmap_spec",
    description:
      "Return the RelationMap subject-first notation grammar (node prefixes, relation operators, chronology) and example.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "validate_relation_map",
    description:
      "Validate RelationMap notation (including no-person-target enforcement) and return node/edge counts and issues.",
    inputSchema: {
      type: "object",
      required: ["source"],
      properties: {
        source: { type: "string", description: "RelationMap notation text." },
        indentSize: { type: "number", description: "Spaces per indentation level (default 2)." },
      },
    },
  },
  {
    name: "render_relation_map",
    description:
      "Parse RelationMap notation and render a deterministic SVG relationship & story-arc map.",
    inputSchema: {
      type: "object",
      required: ["source"],
      properties: {
        source: { type: "string", description: "RelationMap notation text." },
        title: { type: "string", description: "Optional chart title override." },
        showLegend: { type: "boolean", description: "Show relation legend (default true)." },
      },
    },
  },
  {
    name: "query_timeline",
    description:
      "Extract a sorted chronological timeline of dated events/relations from RelationMap notation, optionally filtered by an entity.",
    inputSchema: {
      type: "object",
      required: ["source"],
      properties: {
        source: { type: "string", description: "RelationMap notation text." },
        entity: { type: "string", description: "Optional entity id or name substring filter." },
      },
    },
  },
] as const;

export const MCP_RESOURCES = [
  {
    uri: "relationmap://spec",
    name: "RelationMap Notation Specification",
    description: "Subject-first timeline & relationship notation rules and examples.",
    mimeType: "text/markdown",
  },
] as const;

export async function handleMcpRequest(req: JsonRpcRequest): Promise<JsonRpcResponse | null> {
  const id = req.id ?? null;

  if (req.method === "notifications/initialized") return null;

  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        serverInfo: MCP_SERVER_INFO,
        capabilities: { tools: {}, resources: {} },
      },
    };
  }

  if (req.method === "ping") return { jsonrpc: "2.0", id, result: {} };

  if (req.method === "resources/list") {
    return { jsonrpc: "2.0", id, result: { resources: MCP_RESOURCES } };
  }

  if (req.method === "resources/read") {
    const uri = String(req.params?.uri ?? "");
    if (uri === "relationmap://spec") {
      return {
        jsonrpc: "2.0",
        id,
        result: { contents: [{ uri, mimeType: "text/markdown", text: RELATIONMAP_MCP_SPEC }] },
      };
    }
    return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown resource URI: ${uri}` } };
  }

  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (req.method === "tools/call") {
    const name = String(req.params?.name ?? "");
    const args = (req.params?.arguments ?? {}) as Record<string, unknown>;

    if (name === "get_relationmap_spec") {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: RELATIONMAP_MCP_SPEC }] },
      };
    }

    if (name === "validate_relation_map") {
      const source = String(args.source ?? "");
      const indentSize = typeof args.indentSize === "number" ? args.indentSize : undefined;
      const parsed = parseRelationMap(source, { indentSize });
      const summary = {
        ok: parsed.ok,
        title: parsed.document.title ?? null,
        metadata: parsed.document.metadata,
        counts: {
          nodes: parsed.document.nodes.length,
          edges: parsed.document.edges.length,
          roots: parsed.document.roots.length,
        },
        issues: parsed.issues,
      };
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: !parsed.ok,
          content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
        },
      };
    }

    if (name === "render_relation_map") {
      const source = String(args.source ?? "");
      const title = typeof args.title === "string" ? args.title : undefined;
      const showLegend = typeof args.showLegend === "boolean" ? args.showLegend : undefined;
      const { result: parsed, svg } = parseAndRenderRelationMapSvg(source, { title, showLegend });
      const payload = {
        ok: parsed.ok,
        counts: {
          nodes: parsed.document.nodes.length,
          edges: parsed.document.edges.length,
          roots: parsed.document.roots.length,
        },
        issues: parsed.issues,
        svg,
      };
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: !parsed.ok,
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (name === "query_timeline") {
      const source = String(args.source ?? "");
      const entity = typeof args.entity === "string" ? args.entity : undefined;
      const timeline = queryRelationMapTimeline(source, entity);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ count: timeline.length, timeline }, null, 2) }] },
      };
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${req.method}` } };
}

const isDirectEntry =
  typeof process !== "undefined" &&
  typeof process.argv[1] === "string" &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isDirectEntry) {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", async (chunk: string) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const req = JSON.parse(trimmed) as JsonRpcRequest;
        const res = await handleMcpRequest(req);
        if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
      } catch (err) {
        const errRes: JsonRpcResponse = {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: err instanceof Error ? err.message : "Parse error" },
        };
        process.stdout.write(`${JSON.stringify(errRes)}\n`);
      }
    }
  });
}
