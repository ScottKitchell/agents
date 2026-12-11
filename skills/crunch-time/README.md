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
- **Workers are assigned by action target.** A decision can affect several targets. Each action waits for its prerequisites, then runs in parallel where the changes are independent. For code, each PR usually gets its own worker and worktree. [Cognition on parallel workers](https://cognition.ai/blog/dont-build-multi-agents) · [Anthropic on independent work](https://www.anthropic.com/engineering/multi-agent-research-system) · [Claude Code agent docs](https://code.claude.com/docs/en/agents)
- **Workers are sessions the user can open.** Invoking the skill counts as the user asking for them. Without that, the Claude desktop app routes parts of a task to subagents and only lets the agent start sessions the user asked for in words, and its session tool loads on demand, so the agent reaches for the subagent tool it already has. Subagents remain the fallback where no tool starts a session or thread (Claude Code CLI, and Grok Build, which offers background subagents only), and D1 says so. [Codex subagent threads](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Cursor agent-from-agent request](https://forum.cursor.com/t/create-agent-from-agent-feature-request/148251)
- **Workers use their normal workflow.** Workers handle their assigned tasks and relay updates and questions. The main session owns the decision queue and its formatting. The user can settle a queued decision in either chat.
- **Approval is explicit.** It comes from the wider task, the batch approval, or a decision answer, and covers only what it names. External changes such as pushing, posting, or merging must be named. Discussion-only sessions run nothing and list proposed actions in the recap.

## Iterating

- Try several PRs with clear fixes and genuine review decisions. Check that the batch approval is D1, uses the standard decision card, lists each action and target, accepts a subset, and that approved actions run while the next decision is presented. Repeat with only actions, with prior approval, and in discussion-only mode.
- Approve small actions (a one-line edit, a merge from base, a push) alongside large ones, and answer a decision that settles a small change. Check that each goes to a worker and the next turn follows with no inline work in between. Harness guidance to do small tasks yourself pulls the other way, which is why the skill says the user is waiting.
- In the Claude desktop app, approve actions on two PRs and check that each PR gets its own session, not a subagent. Repeat in Codex and Grok Build, and check that any fallback to subagents is announced in D1.
- Have a worker finish while a decision question is waiting. Check that the main session waits for the user to settle, skip, or defer it, then briefly reports the result alongside the next decision card. Any decision the worker raised gets its own card in queue order.
- Have a worker ask a question in its own chat. Check that the main session links to it at a break and appends a decision only if it needs the user's judgement. Answer in the worker chat and check that the main session records the outcome and drops the queue entry. Repeat with an answer in the main session and check that it reaches the worker.
- Use two PRs that share a rollout decision and can be edited independently once it is settled. Check that related decisions are grouped in the overview where useful, the shared decision appears once ahead of dependent choices, and each PR gets its own worker and worktree after the decision. Include two actions on one PR and check that they go to the same worker.
- Include a clear but external action, such as merging, and check it lands in the batch approval by name rather than as a decision card.
- Mention a doubt that no source raises (for example, "I'm unsure the approach is right") and check that it reaches the queue.
- Run an actions-only session. Have a worker raise a decision while the main session is waiting for actions to finish. Check that it presents the decision before recapping and that the recap cites verification evidence. Repeat and cancel while a worker is running, then check that no new actions start and the recap reports partial changes.
- Check that a source with neither decisions nor actions gets a short summary and the "anything missed?" question, not a manufactured decision.
