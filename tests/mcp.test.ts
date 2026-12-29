// @ts-expect-error bun:test runtime module
import { describe, expect, test } from "bun:test";
import { handleMcpRequest } from "../mcp/server";
import { DEFAULT_RELATION_MAP_EXAMPLE, queryRelationMapTimeline } from "../src/core";

describe("@goker/relationmap-mcp", () => {
  test("validates and renders default mediated network SVG", async () => {
    const res = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "render_relation_map",
        arguments: { source: DEFAULT_RELATION_MAP_EXAMPLE },
      },
    });
    const payload = JSON.parse((res?.result as { content: Array<{ text: string }> }).content[0].text);
    expect(payload.ok).toBe(true);
    expect(payload.counts.nodes).toBeGreaterThan(3);
    expect(payload.svg).toContain("<svg");
  });

  test("extracts chronological timeline filtered by entity", async () => {
    const entries = queryRelationMapTimeline(DEFAULT_RELATION_MAP_EXAMPLE, "aylin");
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0].sortKey).toBeLessThanOrEqual(entries[entries.length - 1].sortKey);

    const mcpRes = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "query_timeline",
        arguments: { source: DEFAULT_RELATION_MAP_EXAMPLE, entity: "bora" },
      },
    });
    const parsed = JSON.parse((mcpRes?.result as { content: Array<{ text: string }> }).content[0].text);
    expect(parsed.count).toBeGreaterThan(0);
  });

  test("rejects direct @person relation targets cleanly", async () => {
    const bad = `- Alice @alice\n  - > @bob "Bob" [friend]\n`;
    const res = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "validate_relation_map", arguments: { source: bad } },
    });
    const parsed = JSON.parse((res?.result as { content: Array<{ text: string }> }).content[0].text);
    expect(parsed.ok).toBe(false);
    expect(parsed.issues.length).toBeGreaterThan(0);
  });
});
