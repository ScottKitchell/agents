# strategy MCP server

An optional MCP server for the [`strategy`](../../skills/strategy/SKILL.md) skill. It reads and writes strategy records (`strategy-record/4`, defined in [`record.md`](../../skills/strategy/references/record.md)) through typed operations that refuse any write that would break the record's rules. It also shows the strategy as an interactive map in hosts that support MCP apps.

The YAML file stays the storage format, so the skill works the same with or without the server. [DESIGN.md](DESIGN.md) explains the concepts, the tools, and what's out of scope.

## Set up

Needs Node.js 20 or later.

```bash
cd mcp/strategy && npm install && npm run build
```

Then register `node <repo>/mcp/strategy/dist/server.js` as a stdio server:

- **Claude Code:** `claude mcp add strategy -- node <repo>/mcp/strategy/dist/server.js`
- **Codex:** `codex mcp add strategy -- node <repo>/mcp/strategy/dist/server.js`, or add `[mcp_servers.strategy]` with `command = "node"` and `args = ["<repo>/mcp/strategy/dist/server.js"]` to `~/.codex/config.toml`
- **Grok Build:** add a stdio MCP server with the same command and arguments in its MCP settings

`record.md` tells the agent to write through the server whenever it's connected. Nothing else in the skill changes.

## Tools

| Tool | Does |
| --- | --- |
| `create_strategy` | Sets up a new record |
| `get_strategy` | Reads a record with a catch-up: progress, what's waiting on the owners, gaps, and the weakest link |
| `save_state` | Adds or updates where you are now, a milestone, a goal, or a risk |
| `save_solution` | Adds or updates a solution at stage `idea` or `considered` |
| `record_decision` | Records an owner's choice; the only way to choose, reject, or supersede a solution, or decide a goal, the diagnosis, or the approach |
| `save_item` | Adds or updates an assumption, signal, hand-off, open question, or source |
| `add_evidence` | Attaches evidence and marks undermined components stale |
| `check_health` | Reports gaps and the weakest link, and saves the agent's maturity ratings |
| `add_log` | Adds the session's log entry |
| `render_overview` | Writes the Markdown overview next to the record |
| `search_playbooks` | Ranks playbooks in the record's library against a goal or situation |
| `show_map` | Opens the map app, or returns a text map where the host can't show apps |

## The map

`show_map` renders the record as states joined by solutions: chosen solutions are solid green, considered ones dashed amber, rejected and superseded ones hidden behind a toggle, and unplaced ideas sit in a tray below. Clicking an item shows its summary, what it assumes, the evidence for and against, and the decision that settled it. The map is read-only, so decisions still happen in the conversation.

In a host without MCP apps, write a standalone copy you can open in a browser:

```bash
npm run preview -- path/to/strategy.yaml
```

## Develop

```bash
npm run typecheck && npm run build && npm test
```

The tests cover each rule the validator enforces, the catch-up, the overview, playbook search, and a stdio smoke test of the built server. One test compares the validator's fields with the schema block in `record.md`, so when you change the schema there, it fails until you change [`src/schema.ts`](src/schema.ts) to match.

[`example/onboarding.yaml`](example/onboarding.yaml) is a small valid record with a playbook library, used by the tests and handy for trying the map.

| File | Holds |
| --- | --- |
| `src/schema.ts` | The record's shape, as Zod schemas |
| `src/validate.ts` | Shape plus graph rules, run on every write |
| `src/store.ts` | Re-read, change, validate, and atomic write |
| `src/operations.ts` | One function per write tool |
| `src/health.ts` | Gaps, the weakest link, and the catch-up |
| `src/overview.ts` | The overview, the Mermaid map, and the text map |
| `src/playbooks.ts` | Playbook search |
| `src/server.ts` | Tool and app registration |
| `app/` | The map app, bundled into one HTML file by `build.mjs` |
