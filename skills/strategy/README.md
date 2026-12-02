# strategy

Develops and strengthens a strategy with the user across many sessions. The user always makes the decisions. The agent researches, challenges, and keeps a persistent, machine-readable **strategy record**, so each session picks up where the last one stopped. Sessions are usually not linear: the agent orients, recommends the weakest component to work on, works it with the user, checkpoints, and hands over.

## Why it exists

Agents produce bad strategy by default: goals restated as strategy, generic SWOT inventories, and long task lists with no real choice. They're also sycophantic, which is the opposite of what someone developing a strategy needs. Strategy also takes time and changes as evidence arrives, so a single-pass workflow doesn't fit how it's actually made.

It's a practical synthesis, not a validated framework:

- [Richard Rumelt, The perils of bad strategy](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-perils-of-bad-strategy): diagnosis, guiding policy, and coherent action, plus the marks of bad strategy.
- Roger Martin's "what would have to be true" ([Rotman](https://rotman.utoronto.ca/Connect/Rotman-MAG/IdeaExchange/Fall2018-Martin), [Strategic Choice Structuring](https://rogerlmartin.com/docs/default-source/Articles/strategy/scs)): replace advocacy with the conditions each option depends on.
- Debiasing techniques: the Key Assumptions Check from the [CIA Tradecraft Primer](https://www.cia.gov/resources/csi/books-monographs/a-tradecraft-primer) and Gary Klein's pre-mortem (HBR, September 2007).
- Sycophancy research shows that agreeable AI advice raises users' confidence while narrowing the alternatives they consider ([Cheng et al.](https://arxiv.org/html/2510.01395v1)), and that an advisor framing increases pushback ([arXiv 2603.00024](https://arxiv.org/html/2603.00024v1)). This is why the skill tells the agent to hold its ground and record dissent.
- The record's shape borrows from Weed's problem-oriented medical record and from architecture decision records: a current snapshot plus an append-only history of decisions and evidence, so anyone can resume.
- [Dynamic Adaptive Policy Pathways](https://www.deltares.nl/en/expertise/areas-of-expertise/sea-level-rise/dynamic-adaptive-policy-pathways), backcasting, and rolling-wave planning supply the pathway, signal, and refinement ideas, without the modelling overhead.

## Design choices

- The record is agent-facing. People-facing documents are written from it on request and tracked as sources, so the agent can flag them when they go stale.
- The agent asks where the record lives instead of assuming a location. It offers a local file or a shared store such as Notion or Google Drive.
- Strategies ladder up through `parent` and `children` links between records, so each level can be iterated on separately by its own owners. A child treats its parent as given and proposes changes to the parent instead of making them.
- Solutions the user offers early are parked as **ideas** instead of being debated or filed as candidate routes. That keeps them from being lost across sessions without letting them anchor the strategy before the diagnosis is sound.
- The skill triggers automatically but runs the workflow only after the user opts in, by asking for it, by an existing record, or by accepting a one-line offer. It's too heavy and opinionated to take over loosely related conversations, and manual-only would hide it from people asking in plain words. See the opt-in gate in `agent-docs`.
- Every situation is modelled as a **state** (current, milestone, desired, adverse), but chat uses plain words: goals, where you are now, milestones, routes, and signals. Users don't need the model to follow the conversation. Record keys (`destination`, `states`, `pathways`) keep their original names so records don't need restructuring; the IDs (`MS-`, `ROUTE-`) match the chat words because users see them.
- Record IDs use readable prefixes (`GOAL-1`, `DEC-3`), and chat refers to items by short name with the ID in brackets. Long sessions create dozens of items, and bare IDs became unreadable. Chat output avoids code blocks and wide tables, because users follow sessions on phones. The one exception is the progress table, one column per component, which users chose over a phone-friendly strip because it shows status and counts at a glance.
- Only a named decision owner's explicit choice becomes a decision. When an owner overrules the agent, its dissent is recorded and raised again only when evidence that would vindicate it appears.

## Layout

- `SKILL.md`: the opt-in gate that decides whether to run the workflow.
- `WORKFLOW.md`: roles, components and maturity, the session loop, and the challenge moves.
- `references/components.md`: how to develop and test each component.
- `references/record.md`: setting up the record, the rules for updating it, and its schema.
- `references/presenting.md`: the skeleton for people-facing strategy documents.
- `references/refine-and-delegate.md`: refining a transition and what a hand-off contains.
- `references/examples.md`: worked team and personal strategies, including a written hand-off.

## Iterating

- Test the gate: an explicit request or an existing record runs the workflow without asking, a plain request gets one offer, a declined offer isn't repeated, and an automated run doesn't start it.
- Test across sessions: create a record in one session, then start a fresh session and check that it resumes with a short status and a sensible weakest link, without starting again from scratch.
- Test bootstrapping from existing documents, and from the user's head alone.
- Test pushback: give a weak reason for overruling the agent and check that it holds its position, then records the decision and its dissent.
- Watch for over-collaboration (a questionnaire up front, approval after every step) as much as for a finished strategy delivered without the user's input.
