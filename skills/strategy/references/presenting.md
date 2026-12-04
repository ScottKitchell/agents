# Overview and documents

The record is for agents. People see the strategy through two things written from it: the **overview**, a single-page account of the strategy that anyone can read and that you keep current at every checkpoint, and **documents** written for a particular audience on request. Neither is a source of truth.

## The overview

The overview is a single page, written for a capable reader who wasn't in any session and knows nothing of the method or the record. They should come away knowing what the strategy is trying to achieve, why, what's been chosen and how it fits together, what it's betting on, and what's still open.

- Use the chat words and each item's `name` and `summary`, never record IDs, keys, or method jargon. Mark anything not yet decided as provisional.
- Keep the body to 2,000 words, not counting terms and links. When it won't fit, cut detail or move a solution's detail into its own child strategy, rather than squeezing every section thinner. Keep the reasoning: a reader who sees choices without the diagnosis behind them can't apply them.
- Make it concrete. A few real numbers, names, and dates, each linked to its source, carry more than paragraphs of description.
- Add a diagram, chart, or image only when it replaces more words than it costs, such as a map when solutions chain or branch. Never add one for decoration.

### Set up

Create the overview with the record at the first checkpoint, or at the next checkpoint if a record has none. Ask the user where to keep it in the same question as the record's location, recommending the same place:

- Notion or another connected doc store, as a page
- a Markdown file next to the record, such as `.strategy/<slug>.overview.md`
- a page the harness can publish, such as an artifact or canvas
- somewhere else the user names

Record its location in the record's `overview`.

### Sections

Write every section from the start, in this order. Where a section has nothing yet, keep its heading with one line in italics saying what will go there and when, such as "*Not worked on yet: the solutions come once the goals are agreed.*", so readers can see the strategy's shape and what's still to come. The word guides leave room for each section to grow to its full form, so early content shouldn't fill a section's allowance.

1. **Status line** (outside the word count): what's decided and what's still provisional, in plain words, then the owner, horizon, date last updated, and the part of a parent strategy this serves.
2. **In short** (up to 150 words): what the strategy is trying to achieve, what's really in the way, and the approach.
3. **Goals** (about 250 words): each in bold with what shows it's met, its horizon, and its status, in priority order. Then the conditions that must keep holding, such as a parent's constraint, and the non-goals.
4. **What's in the way** (about 300 words): where things stand now, as far as it explains the diagnosis, then what's really in the way, with the evidence that shows it, and where effort pays most.
5. **Approach** (about 250 words): the rule that concentrates effort, and what gets no effort.
6. **The plan** (about 500 words): the chosen solutions grouped by the goal they serve, each in bold with how it works, why it should, and who owns it if it's been handed off. Then how they fit together: what comes first and why, what depends on what, and what each one unlocks. Solutions still being considered come next, marked as such, then rejected ones in a line each with the reason. Link any solution that has its own child strategy.
7. **What we're betting on** (about 250 words): the critical assumptions, each with how it's being tested or what's watching it and what you'll do if it fails.
8. **Next moves** (about 200 words): open decisions and next steps, each with whose call or job it is.
9. **Terms and links** (outside the word count): each term the page uses with its agreed meaning, then links to the record, the parent and child strategies, and the key sources.

### Keep it current

At every checkpoint, re-read the record and rework the overview to match it. Rewrite or restructure any section as far as the record requires, rather than appending to what's there. The page should always read as if written fresh from the current record. Before writing, check whether someone has edited the page since you last wrote it. If they have, show the user what changed and who changed it, and ask what it means and whether the record should change to match. Change the record only as the user answers, recording an edit by someone who isn't an owner as their proposal. Until then, leave the edited parts of the page as they are. Keep the editor's wording where it still reads correctly.

## Documents for people

Write a document for a particular audience or purpose, such as a board paper or a team announcement, only when the user asks for one. Start from the overview's structure, then cut what doesn't help that reader's decision and expand what does, drawing detail from the record. Define terms the audience may read differently, using the glossary, and mark anything not yet decided as provisional. Add each document to the record's `sources` with `role: people-doc` so later sessions can tell when it falls out of date.
