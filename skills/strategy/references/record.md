# Strategy record

One record per strategy. It is the agent's working state, not a document for people, so optimise it for exact resumption rather than readability. People see it through the overview.

## Set up

You ask the user steps 1 to 3 and tell them step 5. The record keeper does step 4.

1. Ask the user where to keep it. Offer:
   - a local file, such as `.strategy/<slug>.yaml` in a project or a dedicated strategy repo, which can be versioned
   - a shared store the user has connected, such as Notion, Confluence, or Google Drive, so that other people's sessions can reach it. Store the YAML as a file where the store holds files, or in a doc store as described under [In a doc store](#in-a-doc-store).
2. In the same question, ask where to keep the overview, as described in [overview and documents](presenting.md).
3. Ask who the decision owners are.
4. Create the record from the schema below, seeded from existing documents and the user's account, with each component marked `stated` or `absent`. Then create the overview from it.
5. Tell the user both locations, and suggest they note the record's location somewhere future sessions will find it, such as the agent's memory or the project's instructions.

## In a doc store

A doc store, such as Notion or Confluence, keeps the record as a page that people can also open and edit.

- Put the record on a page of its own, as one `yaml` code block and nothing else. Doc stores reformat lists and headings when they save them, but leave a code block's text as written.
- Change it one item at a time with a targeted search-and-replace, whose old text is the item's current lines, rather than rewriting the whole block. An edit then applies only where the old text still matches, so it can't overwrite a change someone else made to the same lines. If the store reports that an edit didn't match, fetch the record again, report what changed and who changed it, and redo the edit on the current text only if the user agrees.
- Before writing, check for edits by others since your last write through the store's version history, if it has one, instead of re-reading the whole record. Re-read only if someone else has edited it.
- Write YAML the store won't alter: two-space indentation, no tabs, and quoted strings wherever a value contains `: `, `#`, or a leading special character.

## Update rules

- Re-read the record immediately before writing, or in a doc store, check its version history as above. Someone else may have changed it since you loaded it.
- Give every item a stable ID, `PREFIX-n` with the prefixes in the schema, and never reuse one. The current state is always `NOW`. Cross-reference by ID.
- Give every item a `name` of two to four words and a `summary`: one plain sentence that tells someone who has forgotten everything what the item is and why it matters. Chat introduces items with these, so write them for the user, not for yourself.
- Don't delete history. Mark replaced items `superseded`, with `superseded_by`. Keep rejected solutions with the reason they lost.
- Change a solution's `stage` to `chosen` or `rejected`, or the `status` of a goal, the diagnosis, or the approach to `decided`, only after a decision owner's explicit choice, and add a matching entry under `decisions` that lists what it changed. A solution's progress is always a change to its `stage`, never a move to another list. Everything else you write is a draft or proposal, with `proposed_by` when a non-owner proposed it.
- Record ideas in the user's words as solutions at stage `idea`, with `proposed_by` and whatever `from` and `to` they imply, possibly none.
- Record what the stress test finds where it will be used: failure modes as risks, things that must hold as assumptions (marking those that would change the plan `critical`), and findings as evidence. Keep effort and lead time in the solution's `cost`.
- Add evidence as it arrives, and link it to the items it supports or challenges. If it undermines a component, mark that component `stale`.
- Add a glossary term as `agreed` only once a participant has confirmed its meaning; until then it's `proposed`. Write conditions, goals, and summaries in glossary terms, never their `aliases`. When a definition changes, supersede the old term rather than editing it, so earlier decisions keep the meaning they were made with.
- Record `health` as the adviser judged it, and append one `log` entry per session.
- If the record's `schema` is older than the one below, migrate it before writing and report it. From `strategy-record/3`: goals become `goal` states and `current_state` becomes the conditions of `NOW`; milestones keep their IDs as `milestone` states; each route transition becomes a solution that keeps its route's status, with `candidate` as `considered`; parked ideas become `idea` solutions, used ones are dropped in favour of what they shaped, and dropped ones become `rejected`; `guiding_policy` becomes `approach`; `destination`, `pathways`, and `ideas` keys go.
- Validate the YAML after writing.

## Schema

Add fields when the strategy needs them. Leave empty sections out.

```yaml
schema: strategy-record/4
title: ""
scope: ""                   # whose strategy, the decision it informs, the horizon
owners: []                  # decision owners
non_goals: []
parent:                     # the strategy this one ladders up to, if any
  ref: ""                   # location of the parent record or document
  serves: ""                # the parent item this refines, such as HAND-2 or SOL-4
  last_read: YYYY-MM-DD
children: []                # locations of strategies that ladder up to this one
overview: ""                # where the people-facing overview lives
synced: ""                  # ISO time of the last agent write to the record and overview
playbooks: ""               # location of the playbook library, if the user keeps one
updated: YYYY-MM-DD

glossary:                   # agreed meanings of domain terms
  - id: TERM-1
    name: ""                # the term, as used everywhere in the strategy
    summary: ""             # what it means here, in one sentence, checkable where possible
    not: ""                 # what it doesn't mean here, such as the industry sense or a nearby term
    aliases: []             # other words people use for it, which the strategy avoids
    basis: told             # told | sourced | assumed
    source: ""
    status: proposed        # proposed | agreed | superseded
    agreed_by: ""

background:                 # how the domain works, for anyone new to it
  - id: BG-1
    name: ""
    summary: ""             # a few sentences, written for a capable newcomer
    sources: []
    date: YYYY-MM-DD

sources:                    # documents the record draws on or that present it to people
  - id: SRC-1
    name: ""
    ref: ""                 # link or path
    role: input             # input | data | people-doc
    query: ""               # for data: how to pull the latest numbers
    last_read: YYYY-MM-DD

states:                     # the situations, as checkable conditions
  - id: NOW
    kind: now               # now | milestone | goal | risk
    name: ""
    summary: ""
    conditions:
      - text: ""
        basis: told         # told (by a person) | sourced (documented or measured) | assumed | unknown
        evidence: [EVID-1]
  - id: GOAL-1
    kind: goal
    name: ""
    summary: ""
    conditions: []
    horizon: ""             # goals only: when it should hold
    owner: ""               # goals only: whose outcome it is
    aim: achieve            # goals only: achieve (make true) | maintain (must keep holding, such as a guardrail or a parent's constraint)
    status: proposed        # goals only: draft | proposed | decided | superseded
    proposed_by: ""         # any item: set when a non-owner proposed it
    superseded_by: ""       # any item: set when it was replaced
  - id: MS-1
    kind: milestone
  - id: RISK-1
    kind: risk              # a bad situation that could happen instead; model only when it changes what you'd do

diagnosis:
  text: ""                  # what's really in the way
  leverage: ""              # where effort does the most
  status: proposed          # draft | proposed | decided

approach:                   # Rumelt's guiding policy
  text: ""
  not_doing: []
  status: proposed          # draft | proposed | decided

solutions:                  # ways to get from one state to another
  - id: SOL-1
    name: ""
    summary: ""
    from: [NOW]             # empty for an idea not yet placed
    to: [MS-1]              # a milestone, goal, or both; empty for an unplaced idea
    how: ""                 # the action
    why: ""                 # the mechanism: why it should cause the change
    cost: ""                # effort and lead time
    stage: considered       # idea | considered | chosen | rejected | superseded
    needs: [ASM-1]          # assumptions it depends on
    with: []                # solutions that must also happen (AND); alternatives share a from and to (OR)
    playbook: ""            # the playbook it came from, if any
    reason: ""              # why chosen or rejected

assumptions:
  - id: ASM-1
    name: ""
    summary: ""
    basis: assumed          # told | sourced | assumed | unknown, as for conditions
    critical: true          # would the plan change if it failed
    if_false: ""            # what would change in the strategy
    test: ""                # how to check it, or the signal that watches it
    status: open            # open | holding | failed

signals:
  - id: SIG-1
    name: ""
    summary: ""
    watches: [ASM-1]        # assumptions or states, usually milestones or risks
    threshold: ""
    response: ""            # continue | adapt | switch solution | stop | revisit the diagnosis or goals, with specifics
    watcher: ""
    review_by: YYYY-MM-DD

handoffs:                   # parts of the plan packaged for someone else to own
  - id: HAND-1
    name: ""
    summary: ""
    covers: [SOL-1]
    owner: ""               # proposed until confirmed
    contents: ""            # per refine-and-delegate.md
    child: ""               # location of its own strategy record, once it has one

decisions:
  - id: DEC-1
    name: ""
    date: YYYY-MM-DD
    decided_by: ""
    choice: ""
    changes: {SOL-1: chosen, SOL-2: rejected}
    reasons: ""
    reopen_if: ""
    dissent:                # the agent's view when the owner decided against it
      view: ""
      vindicated_if: ""

evidence:
  - id: EVID-1
    name: ""
    date: YYYY-MM-DD
    summary: ""
    source: ""
    kind: measured          # measured | reported | inference
    supports: []
    challenges: []

open_questions:
  - id: Q-1
    name: ""
    summary: ""
    for: ""                 # who must answer, such as the user or the parent's owners
    risk: ""
    next_step: ""

health:
  goals: stated             # absent | stated | challenged | evidenced | stale
  diagnosis: stated
  solutions: absent
  stress_test: absent
  choice: absent
  signals: absent
  handoffs: absent
  bad_strategy_marks: []    # fluff, goal-as-strategy, dodged challenge, no approach (or one that rules nothing out), scattered goals (or no reachable first step), timid goals
  weakest_link: diagnosis
  why: ""

log:
  - date: YYYY-MM-DD
    with: ""                # who took part
    focus: ""
    changes: [GOAL-1, DEC-2]
    next: ""
```
