# Strategy record

One record per strategy. It is the agent's working state, not a document for people, so optimise it for exact resumption rather than readability.

## Set up

1. Ask the user where to keep it. Offer:
   - a local file, such as `.strategy/<slug>.yaml` in a project or a dedicated strategy repo, which can be versioned
   - a shared store the user has connected, such as Notion or Google Drive, so that other people's sessions can reach it. Store the YAML as a file, or as one code block on its own page.
2. Ask who the decision owners are.
3. Create the record from the schema below, seeded from existing documents and the user's account, with each component marked `stated` or `absent`.
4. Tell the user the location, and suggest they keep it somewhere future sessions will find it, such as the agent's memory or the project's instructions.

## Update rules

- Re-read the record immediately before writing. Someone else may have changed it since you loaded it.
- Give every item a stable ID (`D1`, `A3`, `P2`) and never reuse one. Cross-reference by ID.
- Don't delete history. Mark replaced items `superseded`, with `superseded_by`, and keep rejected pathways with the reason they lost.
- Set `status: decided` only after a decision owner's explicit choice, and add a matching entry under `decisions`. Everything else you write is `draft` or `proposed`, with `proposed_by` when a non-owner proposed it.
- Record ideas in the user's words. When one shapes an item, mark it `used` with `used_in`; when it loses, mark it `dropped` with the reason.
- Add evidence as it arrives, and link it to the items it supports or challenges. If it undermines a component, mark that component `stale`.
- Recompute `health` and append one `log` entry per session.
- Validate the YAML after writing.

## Schema

Add fields when the strategy needs them. Leave empty sections out.

```yaml
schema: strategy-record/1
title: ""
scope: ""                   # whose strategy, the decision it informs, the horizon
owners: []                  # decision owners
parent:                     # the strategy this one ladders up to, if any
  ref: ""                   # location of the parent record or document
  serves: ""                # the parent item this refines, such as H2 or P1/S0-S1a
  last_read: YYYY-MM-DD
children: []                # locations of strategies that ladder up to this one
updated: YYYY-MM-DD

sources:                    # documents the record draws on or that present it to people
  - id: SRC1
    ref: ""                 # link or path
    role: input             # input | data | people-doc
    query: ""               # for data: how to pull the latest numbers
    last_read: YYYY-MM-DD

destination:
  conditions:
    - id: D1
      text: ""
      status: proposed      # draft | proposed | decided | superseded
  horizon: ""
  non_goals: []
  constraints: []

current_state:
  - id: C1
    text: ""
    basis: told             # told (by a person) | sourced (documented or measured) | assumed | unknown
    evidence: [E1]

diagnosis:
  challenge: ""
  leverage: ""
  status: proposed

assumptions:
  - id: A1
    text: ""
    basis: assumed
    if_false: ""            # what would change in the strategy
    test: ""                # how to check it, or the signal that watches it
    status: proposed

pathways:
  - id: P1
    summary: ""
    mechanism: ""           # why it should work
    transitions:
      - { from: S0, to: S1a, action: "", why: "" }
    depends: ""             # AND / OR logic, shared prerequisites
    risks: []
    status: candidate       # candidate | chosen | rejected | superseded
    reason: ""              # why chosen or rejected

guiding_policy:
  text: ""
  not_doing: []
  status: proposed

signals:
  - id: G1
    watch: ""
    threshold: ""
    response: ""
    watcher: ""
    review_by: YYYY-MM-DD

handoffs:
  - id: H1
    transition: P1/S0-S1a
    owner: ""               # proposed until confirmed
    brief: ""               # contents per refine-and-delegate.md
    child: ""               # location of its own strategy record, once it has one

decisions:
  - id: X1
    date: YYYY-MM-DD
    decided_by: ""
    choice: ""
    reasons: ""
    alternatives: []
    reopen_if: ""
    dissent:                # the agent's view when the owner decided against it
      view: ""
      vindicated_if: ""

evidence:
  - id: E1
    date: YYYY-MM-DD
    summary: ""
    source: ""
    kind: measured          # measured | reported | inference
    supports: []
    challenges: []

open_questions:
  - id: Q1
    text: ""
    risk: ""
    next_step: ""

ideas:                      # parked until the component they might serve is worked on
  - id: I1
    text: ""                # the user's words, lightly cleaned
    raised_by: ""
    date: YYYY-MM-DD
    might_serve: []         # components or items, such as pathways or D2
    status: parked          # parked | used | dropped
    used_in: ""             # the item it shaped, such as P3
    reason: ""              # why it was dropped

health:
  destination: stated       # absent | stated | challenged | evidenced | stale
  diagnosis: stated
  pathways: absent
  stress_test: absent
  choice: absent
  signals: absent
  handoffs: absent
  bad_strategy_marks: []    # fluff, goal-as-strategy, dodged challenge, no guiding policy
  weakest_link: diagnosis
  why: ""

log:
  - date: YYYY-MM-DD
    with: ""                # who took part
    focus: ""
    changes: [D1, X2]
    next: ""
```
