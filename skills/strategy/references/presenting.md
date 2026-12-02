# Presenting the strategy to people

Write people-facing documents from the strategy record when the user asks for them. The record remains the source of truth. Add each document to the record's `sources` with `role: people-doc` so that later sessions can tell when it falls out of date.

## Default skeleton

Put the chosen approach and its reasoning first. Cut sections that don't help the reader's decision and expand those that do. Mark anything that isn't yet decided as provisional.

1. **Goals:** the desired state, success evidence, horizon, and non-goals.
2. **Diagnosis:** the current state in a few lines, the binding constraint, and the key assumptions, each marked as evidence, assumption, or unknown.
3. **Options:** a few materially different routes, each with its mechanism and main risk.
4. **Choice:** the guiding policy, the chosen route, why the alternatives lose, and what gets no effort.
5. **Signals and responses:** observable conditions paired with what we would do.
6. **Next move:** the first actions, who decides, and any hand-off that's ready.

A personal strategy may fit in a few paragraphs. A company strategy may need a durable brief with supporting evidence and a dependency map.

## Representing routes

Default to readable prose and a compact table, using the record's milestone IDs (MS-1a, MS-1b) and NOW for where you are now.

| From | Action and why it should work | To, and evidence it was reached | Dependencies and uncertainty |
| --- | --- | --- | --- |

Add a Mermaid diagram when branching, convergence, or dependencies are easier to see than to read.
