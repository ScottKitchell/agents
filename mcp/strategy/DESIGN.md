# Strategy MCP server: design

An optional MCP server that owns strategy records for the [`strategy`](../../skills/strategy/SKILL.md) skill, and an MCP app that shows the strategy as an interactive map. The skill keeps working without it: the YAML file stays the storage format and [`record.md`](../../skills/strategy/references/record.md) stays the canonical schema.

## Why

Today the agent enforces the record's rules by reading prose: stable IDs, no deletions, a solution is chosen only by an owner's decision, validate after writing. Agents drift on rules like these. A server turns them into operations that cannot break them, and gives people a map they can click instead of a Mermaid block.

It earns its place only if it removes failure modes the file-only skill has. The prototype should prove two things: typed operations keep records valid with less agent effort, and the map helps someone catch up faster than the Markdown overview.

## Where it lives

A new top-level folder, `mcp/strategy/`, listed under "Other resources" in the repo README. Not inside `skills/strategy/`, because the `skills` CLI would copy Node code into every agent's skills directory. The skill gains one line in `record.md`: if a strategy MCP server is connected, write through it, since its tools apply these update rules and validate on every write.

## Concepts

The server adds no strategy concepts. Its tools are the record's concepts plus three of its own:

| Concept | Meaning | Owns | Must not |
| --- | --- | --- | --- |
| **Record store** | Reads and writes one YAML record by path | Atomic re-read, validate, write; rejecting writes that would leave the record invalid | Hold state between calls, or cache a record |
| **Validator** | The executable form of `strategy-record/4` | Shape checks and graph rules (below) | Rate maturity, which is the agent's judgement |
| **Map app** | A `ui://` view of one record | Layout, colour by stage, click-through to an item | Write to the record |

What would force a change: a new schema version (the validator follows `record.md`), or a host that can't render apps (the overview already covers that).

## Tools

Named for what they do in the strategy, using the record's words. Every write tool takes the record `path`, re-reads the file, applies one change, validates, and writes atomically, or returns the validation errors and writes nothing.

| Tool | Does | Rules it enforces |
| --- | --- | --- |
| `create_strategy` | Set up a new record with title, scope, owners | Seeds `NOW`; refuses to overwrite |
| `get_strategy` | Return the record plus a catch-up: progress, items waiting on owners, signals past `review_by`, the weakest link | Read only |
| `save_state` | Add or update a now, milestone, goal, or risk | `NOW` is the only `now`; `kind` never changes; goal `status: decided` only via a decision |
| `save_solution` | Add or update a solution at stage `idea` or `considered` | `considered` needs `from`, `to`, and `why`; `chosen`, `rejected`, and `superseded` are refused here |
| `record_decision` | Record an owner's choice and apply its `changes` | `decided_by` must be an owner; the only way to choose, reject, or supersede a solution, or decide a goal, the diagnosis, or the approach; `rejected` needs a `reason` |
| `save_item` | Add or update an assumption, signal, hand-off, open question, or source | IDs and references resolve |
| `add_evidence` | Attach evidence to the items it supports or challenges, optionally marking components `stale` | Linked IDs exist |
| `check_health` | Report structural gaps, set maturity ratings, and compute the weakest link | Weakest link = lowest maturity, ties broken upstream first (goals, diagnosis, solutions, …); the agent may override with a `why` |
| `add_log` | Append the session's log entry | One per session date |
| `render_overview` | Write the Markdown overview from the record, with the story paragraph the agent supplies | Follows `presenting.md`; never shows IDs |
| `search_playbooks` | Rank playbooks in the record's library against a goal or situation | Read only |
| `show_map` | Open the map app for a record; returns a text map for hosts without apps | Read only |

**Graph rules** the validator checks on every write: IDs are unique, never reused, and use the right prefix; every reference resolves; there is exactly one `NOW`; a `chosen` or `rejected` solution has a decision whose `changes` set that stage; a `considered` solution links real states; superseded items name `superseded_by`; nothing that existed before a write disappears from it (no deletions).

Two things stay with the agent on purpose: maturity ratings and the overview's story. They are judgement, and the server would only fake them.

## Map app

States are nodes, laid out left to right by distance from `NOW`, with goals on the right and risks below what they threaten. Solutions are edges coloured by stage: chosen solid green, considered dashed amber, ideas dotted grey in a tray of unplaced ideas, rejected and superseded hidden behind a toggle. Clicking a node or edge opens a side panel with its summary, conditions or mechanism, the assumptions it needs with their status, the evidence for and against it, and the decision that settled it. A header shows the progress table.

The app reads the record through `get_strategy` and never writes. Changes go through the conversation, so the owner's decisions stay explicit.

## Portability

MCP works in Claude Code, Codex, and Grok Build, so the README gives the server config for each. MCP apps render in some hosts (Claude desktop and web, ChatGPT, VS Code) and not in terminal agents. There, `show_map` returns a text map, `render_overview` covers the rest, and `npm run preview` writes the map as a standalone HTML file, so nothing depends on the app.

## Stack

TypeScript on Node with `@modelcontextprotocol/server` (v2), `@modelcontextprotocol/ext-apps` for the app, `zod` for the schema, and `yaml` for storage. The app is plain TypeScript and SVG bundled into one HTML file with `esbuild`; no UI framework. Stdio transport only.

A test extracts the YAML example from `record.md` and validates it, so the prose schema and the validator can't drift apart.

## Out of scope for the prototype

- Migrating `strategy-record/3`. The server refuses older records and tells the agent to migrate per `record.md`.
- Saving playbooks. Saving goes outside the strategy and needs the user's yes, so the agent keeps doing it by hand for now.
- Shared stores such as Notion or Drive. Local files only.
- Preserving YAML comments on write. Keys are written in schema order instead.
- Editing from the map.

## Settled choices

- **One `save_item` for plain items.** Assumptions, signals, hand-offs, open questions, and sources have no special rules, so one tool with a typed `item` keeps the list to twelve.
- **`show_map` is its own tool.** `get_strategy` doesn't open the map, so hosts don't render one on every read.
