# Overview and documents

The record is for agents. People see the strategy through two things written from it: the **overview**, a living one-page view the user keeps open while working, and **documents** written for a particular audience on request. Neither is a source of truth, and both use the chat words, never record IDs or keys.

## The overview

Keep it current at every checkpoint, so the user can see the whole strategy and how complete it is while the conversation is deep in one part of it, and can catch up in a minute after time away.

Where the harness can render or publish a page, such as an artifact, canvas, or shared doc, use that and give the user the link. Otherwise write a Markdown file next to the record, such as `.strategy/<slug>.overview.md`. Record its location in the record's `overview`.

Include, in this order, leaving out sections that are still empty:

1. **The story so far:** one short paragraph covering what the strategy is trying to achieve, where things stand now, what's really in the way, and the approach, marking anything not yet decided as provisional.
2. **Waiting on you:** each open decision or question as an unticked checkbox, with a sentence of context.
3. **Checklist:** each component as a heading with its maturity in plain words (`absent` is not started, `stated` a rough draft, `challenged` tested, `evidenced` backed by evidence, and `stale` needs another look), then the parts of its "strong when" test from WORKFLOW.md as checkboxes, ticked when met. Add the bad-strategy marks still present. For example:

   **Goals**: good enough to build on
   - [x] Checkable, with a horizon and owner
   - [x] Non-goals stated
   - [ ] Doesn't presuppose a solution ("a partner programme exists" still does)

4. **The map:** a diagram from where you are now through the milestones to the goals, with solutions as labelled arrows. Show chosen solutions as solid lines and considered ones as dashed, mark risks, and leave out rejected solutions. List unplaced ideas below it. Use a Mermaid flowchart where it renders, or an indented list otherwise. For example:

   ```mermaid
   flowchart LR
     NOW[Where we are now] -->|Partner pilot| M1[Pilot agreed]
     NOW -.->|Direct test| M1
     M1 -->|Run the pilot| M2[Economics proven]
     M2 --> G[Repeatable acquisition]
     M1 -.- R[Risk: partner demands exclusivity]
   ```

5. **What we're betting on:** the critical assumptions, each with its status and the signal watching it.
6. **Recent decisions:** the last few, each with its reason.
7. **Terms and background:** each agreed term with its definition and the words it replaces, then the background notes with their sources, so someone joining can read the rest correctly.

## Documents for people

Write people-facing documents from the record when the user asks for them. Add each to the record's `sources` with `role: people-doc` so later sessions can tell when it falls out of date.

Put the chosen approach and its reasoning first. Cut sections that don't help the reader's decision and expand those that do. Mark anything not yet decided as provisional.

1. **Goals:** what success looks like, the evidence for it, the horizon, and non-goals.
2. **Diagnosis:** where you are now in a few lines, what's really in the way, and the key assumptions, each marked with how it's known (told, sourced, assumed, or unknown).
3. **Solutions considered:** a few materially different ones, each with its mechanism and main risk.
4. **Choice:** the approach, the plan, why the alternatives lose, and what gets no effort.
5. **Signals and responses:** what will be watched, and what happens when it moves.
6. **Next move:** the first actions, who decides, and any hand-off that's ready.

Define any term the audience may read differently, using the glossary. A personal strategy may fit in a few paragraphs. A company strategy may need a longer document with supporting evidence and the map from the overview.
