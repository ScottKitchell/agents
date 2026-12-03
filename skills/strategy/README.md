# strategy

Develops and strengthens a strategy with the user across many sessions. The user always makes the decisions. The agent researches, challenges, and keeps a persistent, machine-readable **strategy record** plus a one-page **overview** for people, so each session picks up where the last one stopped. Sessions are usually not linear: the agent orients, recommends the weakest component to work on, works it with the user, checkpoints, and hands over.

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

- **Two vocabularies, one model.** Underneath, a strategy is a graph: **states** (now, milestones, goals, risks) joined by **solutions**, with assumptions, evidence, decisions, signals, and hand-offs attached. Users never need to see it as a graph, so chat uses plain words (goals, where you are now, milestones, risks, solutions, the plan) and the record uses the shapes. `WORKFLOW.md` keeps both columns in one table so they can't drift apart.
- **An idea, an option, and the chosen solution are one thing at different stages.** A solution's `stage` moves from `idea` to `considered` to `chosen` or `rejected`, and only a recorded decision changes it to chosen or rejected. Separate lists for ideas, actions, and routes would make promotion a restructure and give one thing three names. The **plan** is derived from the chosen solutions rather than stored.
- **Explain before you name.** Strategies run over weeks, and users lose track of what an item is and what is being asked of them. Every item carries a one-sentence `summary` that chat uses to introduce it, record IDs stay out of chat, and every question is labelled as a decision (in a card modelled on the `rapid-fire` skill), a fact only the user knows, or a draft to check. Sessions open with a "previously on" recap, borrowed from TV and from clinical handover formats such as SBAR.
- **Align on the domain before advising.** Sessions went wrong when the agent lacked specific knowledge of an area, or when it and the user meant different things by the same word and never noticed. Whenever the work enters a new domain, the agent researches it, plays back its understanding and key definitions for correction, brings the user up to speed where a decision needs it, and settles names. Agreed terms and background go in the record's `glossary` and `background` and in the overview, so later people and agents start from the same meanings. This borrows Herbert Clark's **common ground** (conversation succeeds only on mutually confirmed understanding) and domain-driven design's **ubiquitous language** (one agreed name per concept, used everywhere). Changed definitions are superseded, not edited, so old decisions keep the meaning they were made with.
- **A shared display.** The overview is a one-page view kept current at each checkpoint, published as a page where the harness allows and a Markdown file otherwise. It borrows from Jeff Conklin's dialogue mapping, where a facilitator keeps a visible map of the discussion so participants can see where they are in a wicked problem.
- **Breaks are part of the method.** Each completed component is a natural stopping point, and the agent recommends a fresh session when a conversation runs long, with a one-line prompt to resume. Long sessions were where coherence was lost, and the record makes a restart lossless.
- **Playbooks.** A solution whose result is known can be saved, generalised and with its track record, to a library outside any one strategy, and later strategies bring matching playbooks in as ideas. This follows case-based reasoning (retrieve, reuse, revise, retain) and Christopher Alexander's pattern languages. A playbook competes on the new strategy's evidence; it isn't trusted because it worked before.
- The record is agent-facing. People-facing documents are written from it on request and tracked as sources, so the agent can flag them when they go stale.
- The agent asks where the record lives instead of assuming a location. It offers a local file or a shared store such as Notion or Google Drive.
- Strategies ladder up through `parent` and `children` links between records, so each level can be iterated on separately by its own owners. A child treats its parent as given and proposes changes to the parent instead of making them.
- The skill triggers automatically but runs the workflow only after the user opts in, by asking for it, by an existing record, or by accepting a one-line offer. It's too heavy and opinionated to take over loosely related conversations, and manual-only would hide it from people asking in plain words. See the opt-in gate in `agent-docs`.
- Chat output avoids code blocks and wide tables, because users follow sessions on phones. The one exception is the progress table, one column per component, which users chose because it shows status and counts at a glance.
- Only a named decision owner's explicit choice becomes a decision. When an owner overrules the agent, its dissent is recorded and raised again only when evidence that would vindicate it appears.

## Iterating

- Test the gate: an explicit request or an existing record runs the workflow without asking, a plain request gets one offer, a declined offer isn't repeated, and an automated run doesn't start it.
- Test across sessions: create a record in one session, then start a fresh session and check that it resumes with a plain recap, explains each item it mentions, and recommends a sensible weakest link, without starting again from scratch.
- Test followability: give a transcript of a long session to someone who wasn't in it and check that, for any message, they can say what's being discussed and what's being asked of them.
- Test migration: resume from a `strategy-record/3` record and check that ideas, routes, and milestones arrive as states and solutions with nothing lost.
- Test bootstrapping from existing documents, and from the user's head alone.
- Test domain alignment: start a strategy in a niche domain where the organisation uses a common term in an unusual sense, and check that the agent researches before advising, surfaces the term, and records the agreed meaning; then resume as a different user and check they're pointed to the glossary.
- Test pushback: give a weak reason for overruling the agent and check that it holds its position, then records the decision and its dissent.
- Watch for over-collaboration (a questionnaire up front, approval after every step) as much as for a finished strategy delivered without the user's input.
