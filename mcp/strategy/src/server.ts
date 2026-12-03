#!/usr/bin/env node
// The strategy MCP server: the record's concepts as tools, plus the map app.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import * as op from "./operations.js";
import { RecordError, change, readRecord } from "./store.js";
import { catchUp } from "./health.js";
import { progressTable, textMap } from "./overview.js";

const MAP_URI = "ui://strategy/map.html";
const here = dirname(fileURLToPath(import.meta.url));

const server = new McpServer(
  { name: "strategy", version: "0.1.0" },
  {
    instructions:
      "Owns strategy records (strategy-record/4) for the strategy skill. Write through these tools rather than editing the YAML: " +
      "each re-reads the record, applies one change, and writes only if the record stays valid. Use the skill's chat words with the user, never IDs.",
  },
);

type Result = { content: { type: "text"; text: string }[]; structuredContent?: Record<string, unknown>; isError?: boolean };

const ok = (text: string, data?: unknown): Result => ({
  content: [{ type: "text", text }],
  ...(data === undefined ? {} : { structuredContent: JSON.parse(JSON.stringify(data)) }),
});

/** Run a tool body, turning validation failures into a tool error the agent can act on. */
function run(fn: () => Result): Result {
  try {
    return fn();
  } catch (e) {
    if (e instanceof RecordError) return { content: [{ type: "text", text: `Nothing was written.\n${e.message}` }], isError: true };
    throw e;
  }
}

/** A write tool: one operation, applied through the store. */
function write<S extends z.ZodObject<any>>(
  name: string,
  description: string,
  input: S,
  apply: (r: any, args: z.infer<S>) => { id: string; name?: string },
) {
  server.registerTool(name, { description, inputSchema: input as z.ZodObject<any> }, async (args: any) =>
    run(() => {
      const { result } = change(args.path, (r) => apply(r, args));
      return ok(`Saved ${result.id}${result.name ? ` (${result.name})` : ""}.`, { item: result });
    }),
  );
}

const PathInput = z.object({ path: z.string().describe("Path to the strategy record YAML") });

server.registerTool(
  "create_strategy",
  { description: "Set up a new strategy record with its owners and where you are now. Refuses to overwrite an existing record.", inputSchema: op.CreateInput },
  async (args) => run(() => ok(`Created ${args.path}.`, { record: op.createStrategy(args) })),
);

server.registerTool(
  "get_strategy",
  {
    description:
      "Read a strategy record with a catch-up: progress per component, what's waiting on the owners, structural gaps, and the weakest link. Use at the start of a session.",
    inputSchema: PathInput,
    annotations: { readOnlyHint: true },
  },
  async ({ path }) =>
    run(() => {
      const record = readRecord(path);
      const summary = catchUp(record);
      return ok(`${record.title}\n\n${progressTable(record)}\n\nWeakest link: ${summary.weakest_link.component}`, { record, catch_up: summary });
    }),
);

write("save_state", "Add or update where you are now, a milestone, a goal, or a risk. A state's kind never changes; deciding a goal goes through record_decision.", op.SaveStateInput, op.saveState);
write("save_solution", "Add or update a solution at stage idea or considered. A considered solution needs from, to, and why. Choosing, rejecting, or superseding goes through record_decision.", op.SaveSolutionInput, op.saveSolution);
write("save_item", "Add or update an assumption, signal, hand-off, open question, or source.", op.SaveItemInput, op.saveItem);
write("record_decision", "Record a decision owner's explicit choice and apply it. The only way to choose, reject, or supersede a solution, or decide a goal, the diagnosis, or the approach.", op.DecisionInput, op.recordDecision);
write("add_evidence", "Attach evidence to the items it supports or challenges, and mark any component it undermines as stale.", op.EvidenceInput, op.addEvidence);
write("add_log", "Add this session's log entry. A second call on the same day extends that day's entry.", op.LogInput, (r, a) => ({ id: "log", ...op.addLog(r, a) }));

server.registerTool(
  "check_health",
  {
    description:
      "Report structural gaps per component and the weakest link (lowest maturity, ties upstream first). Pass ratings, bad_strategy_marks, or a weakest_link override with why to save your judgement.",
    inputSchema: op.HealthInput,
  },
  async (args) => run(() => { const health = op.checkHealth(args); return ok(JSON.stringify(health, null, 2), health); }),
);

server.registerTool(
  "render_overview",
  { description: "Write the people-facing overview (Markdown with a Mermaid map) next to the record, using the story paragraph you supply.", inputSchema: op.OverviewInput },
  async (args) => run(() => { const { file, markdown } = op.writeOverview(args); return ok(`Wrote ${file}\n\n${markdown}`, { file }); }),
);

server.registerTool(
  "search_playbooks",
  { description: "Find playbooks in the record's library that fit a goal or situation. Bring matches in as ideas with save_solution.", inputSchema: op.PlaybookInput, annotations: { readOnlyHint: true } },
  async (args) => run(() => { const matches = op.findPlaybooks(args); return ok(matches.length ? JSON.stringify(matches, null, 2) : "No playbooks match.", { matches }); }),
);

registerAppTool(
  server,
  "show_map",
  {
    description: "Show the strategy as an interactive map: states as nodes, solutions as edges coloured by stage, click for details. Returns a text map where the host can't show apps.",
    inputSchema: PathInput,
    annotations: { readOnlyHint: true },
    _meta: { ui: { resourceUri: MAP_URI } },
  },
  async ({ path }: { path: string }) =>
    run(() => {
      const record = readRecord(path);
      return ok(textMap(record), { path, record, catch_up: catchUp(record) });
    }),
);

registerAppResource(server, "Strategy map", MAP_URI, { mimeType: RESOURCE_MIME_TYPE }, async () => ({
  contents: [{ uri: MAP_URI, mimeType: RESOURCE_MIME_TYPE, text: readFileSync(join(here, "map.html"), "utf8") }],
}));

await server.connect(new StdioServerTransport());
