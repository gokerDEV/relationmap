/**
 * Embeddable surface for hosting RelationMap inside next.goker.art (or any React 19 shell).
 */

export { RelationMapEditor } from "../components/relation-map-editor";
export * from "../core";

export type RelationMapExportFormat = "svg" | "ftmd";

export interface RelationMapStudioHostContract {
  /** Optional initial RelationMap source (e.g. from saved project or MCP handoff). */
  initialSource?: string;
  /** Host quota/auth gate invoked before high-value exports. Return false to block. */
  onBeforeExport?: (format: RelationMapExportFormat) => Promise<boolean> | boolean;
  /** Telemetry/toast hook after export completes. */
  onExportComplete?: (format: RelationMapExportFormat) => void;
}

export const RELATION_MAP_STUDIO_META = {
  id: "relationmap",
  title: "Relation Map",
  route: "/relationmap",
  mcpServer: "@goker/relationmap-mcp",
  storage: "localstorage",
  quotaActions: ["svg"] as const,
} as const;
