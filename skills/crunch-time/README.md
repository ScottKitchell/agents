# crunch-time

Clears tickets, tasks, PR reviews, feedback, notes and threads fast. It runs the clear actions in the background, after one batch approval, while the user works through only the decisions that need their judgement, each with a recommendation. Manual-only, so it runs only when invoked.

## Why it exists

Agents either ask the user about everything or decide everything themselves. Reviews and feedback mix clear fixes, settled questions, and duplicates with a few real trade-offs. This skill does the investigation and sorting so the user spends attention only on decisions, never gets a question without a recommendation, and doesn't wait for the work between questions.

Design choices:

- **Decisions and actions are separate concepts.** Every finding becomes a decision (credible alternatives, needs judgement), an action (clear course, needs only approval), or nothing. Separating judgement from approval means a large but obvious change, such as a merge, never masquerades as a decision.
- **Stable IDs**, so the user can answer out of order or in bundles.
- **Overview, then one decision at a time**, with an all-at-once view on request. One-at-a-time keeps discussion attached to each decision. Practitioner advice favours batching similar routine choices to cut switching cost, which is why actions share one batch approval and the overview groups related titles. No controlled evidence favours either presentation, so this is a preference to revisit from real use.
- **The user's head is a source.** Doubts they state, constraints revealed in their answers, and one closing "anything missed?" can all add decisions. The closing question is asked even when inspection found no decisions, since the user's doubts may then be the only ones. This borrows the elicitation strength of Matt Pocock's `grill-me` without its exhaustive interview.
- **Approvable recommendations.** Modelled on the **completed staff work** doctrine: each recommendation should be specific enough to approve as written.
- **Actions run in background workers.** Cognition's [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) shows parallel workers clash when they lack upstream decisions, and Anthropic's [multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) finds parallelism suits independent work, not heavily dependent work. So briefs carry the rationale and conditions, an action waits while an unsettled decision could change it, and each set of files has one worker (the partitioning advice in Claude Code's [agent docs](https://code.claude.com/docs/en/agents)). Workers return new findings, which are classified like any other, so nothing interrupts a discussion.
- **Approval is explicit.** It comes from the wider task, the batch approval, or a decision answer, and covers only what it names. External changes such as pushing, posting, or merging must be named. Discussion-only sessions run nothing and list proposed actions in the recap.

## Iterating

- Try several PRs with clear fixes and genuine review decisions. Check that the batch approval is D1, uses the standard decision card, lists each action and target, accepts a subset, and that approved actions run while the next decision is presented. Repeat with only actions, with prior approval, and in discussion-only mode.
- Approve small actions (a one-line edit, a merge from base, a push) alongside large ones, and answer a decision that settles a small change. Check that each goes to a worker and the next decision appears in the same turn, with no inline work in between. Harness guidance to do small tasks yourself pulls the other way, which is why the skill says the user is waiting.
- Include a clear but external action, such as merging, and check it lands in the batch approval by name rather than as a decision card.
- Mention a doubt that no source raises (for example, "I'm unsure the approach is right") and check that it reaches the queue.
- Finish normally and check the recap cites verification evidence. Have a worker return a finding that needs judgement and check it reaches the queue at the next break. Repeat and cancel while a worker is running, then check that no new actions start and the recap reports partial changes.
- Check that a source with neither decisions nor actions gets a short summary and the "anything missed?" question, not a manufactured decision.
