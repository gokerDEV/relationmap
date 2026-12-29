import { parseRelationMap, type RelationMapDocument } from "../lib/relationmap";

export {
  DEFAULT_RELATION_MAP_EXAMPLE,
  DEFAULT_RELATION_MAP_THEME,
  parseAndRenderRelationMapSvg,
  parseRelationMap,
  renderRelationMapSvg,
  type RelationMapDocument,
  type RelationMapEdge,
  type RelationMapIssue,
  type RelationMapIssueSeverity,
  type RelationMapLinkKind,
  type RelationMapNode,
  type RelationMapNodeType,
  type RelationMapParseOptions,
  type RelationMapParseResult,
  type RelationMapRenderOptions,
  type RelationMapTheme,
} from "../lib/relationmap";

export interface TimelineEntry {
  date: string;
  sortKey: number;
  subjectId: string;
  subjectLabel: string;
  targetId: string;
  targetLabel: string;
  targetType: string;
  relationKind: string;
  tags: string[];
  note?: string;
}

function parseDateSortKey(date?: string): number {
  if (!date) return Number.POSITIVE_INFINITY;
  const m = date.match(/-?\d{1,4}/);
  return m ? Number(m[0]) : Number.POSITIVE_INFINITY;
}

/** Extract chronological timeline entries from a RelationMap document (optionally filtered by entity id or label). */
export function queryRelationMapTimeline(
  source: string | RelationMapDocument,
  entityFilter?: string,
): TimelineEntry[] {
  const doc = typeof source === "string" ? parseRelationMap(source).document : source;
  const nodeById = new Map(doc.nodes.map((n) => [n.id, n]));
  const needle = entityFilter?.trim().toLowerCase();

  const entries: TimelineEntry[] = [];
  for (const edge of doc.edges) {
    const subj = nodeById.get(edge.rootId) ?? nodeById.get(edge.sourceId);
    const target = nodeById.get(edge.targetId);
    if (!subj || !target) continue;

    const date = edge.date ?? target.date;
    if (!date) continue;

    if (needle) {
      const hay = `${subj.id} ${subj.label} ${target.id} ${target.label} ${edge.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(needle)) continue;
    }

    entries.push({
      date,
      sortKey: parseDateSortKey(date),
      subjectId: subj.id,
      subjectLabel: subj.label,
      targetId: target.id,
      targetLabel: target.label,
      targetType: target.type,
      relationKind: edge.kind,
      tags: edge.tags,
      note: edge.note ?? target.note,
    });
  }

  entries.sort((a, b) => a.sortKey - b.sortKey || a.date.localeCompare(b.date));
  return entries;
}

/** Compact RelationMap notation guide provided to AI assistants via MCP. */
export const RELATIONMAP_MCP_SPEC = `# RelationMap Notation — Timeline & Story-Arc Mapping

Subject-first Markdown-like syntax for mapping people, events, institutions, organizations, places, and documents over time.

Node ID prefixes:
  @id   person (top-level subjects ONLY — never use @person as a relation target!)
  f:id  family
  g:id  group / faction / organization / company
  i:id  institution / order / school
  p:id  place / planet / city
  e:id  event / battle / treaty / turning point
  m:id  media / publication
  s:id  sector / ideology
  d:id  document / artifact

Relation operators:
  >   confirmed / direct
  ~>  weak / informal
  ?>  claimed / uncertain
  x>  ended / split / betrayed / left
  !>  critical turning point

Fields:
  "Label"  first-use display name (repeated IDs merge automatically!)
  #hex     subject color (top-level) or optional node accent
  [tag]    role or relation tag
  (date)   year or range for chronological timeline ordering
  {note}   optional note

Example (Star Wars character arc):
\`\`\`markdown
---
map: story-arc
universe: Star Wars
---

# Skywalker Saga Arc

- Anakin Skywalker @anakin #dc2626 [jedi]
  - > i:jedi_order "Jedi Order" [padawan] (32 BBY)
    - !> e:order_66 "Order 66" #dc2626 [betrayal] (19 BBY)
      - > g:galactic_empire "Galactic Empire" [darth-vader] (19 BBY)
        - !> e:battle_endor "Battle of Endor" [redemption] (4 ABY)

- Luke Skywalker @luke #2563eb [rebel]
  - > g:rebel_alliance "Rebel Alliance" [pilot] (0 BBY)
    - > i:jedi_order [jedi-knight] (3 ABY)
      - !> e:battle_endor [duel] (4 ABY)
\`\`\`
`;
