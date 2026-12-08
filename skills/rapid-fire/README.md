# rapid-fire

Turns sources (PR reviews, feedback, notes, threads) into a short queue of decisions that genuinely need human judgement, each with context and a recommendation, then works through them with the user one at a time.

## Why it exists

Agents either ask the user about everything or decide everything themselves. Reviews and feedback mix routine fixes, settled questions, and duplicates with a few real trade-offs. This skill does the investigation and filtering so the user spends attention only on judgement calls, and never gets a question without a recommendation.

Design choices:

- **Filter hard.** Anything with a clear fix, a policy answer, or a resolution already in the source stays out of the queue.
- **Stable IDs**, so the user can answer out of order or in bundles.
- **Overview, then one decision at a time**, with an all-at-once view on request. One-at-a-time keeps discussion attached to each decision. Practitioner advice favours batching similar routine choices to cut switching cost; the overview groups related titles for that reason. No controlled evidence favours either, so this is a preference to revisit from real use.
- **The user's head is a source.** Doubts they state, constraints revealed in their answers, and one closing "anything not covered?" can all add decisions. This borrows the elicitation strength of Matt Pocock's `grill-me` without its exhaustive interview.
- **Approvable recommendations.** Modelled on the **completed staff work** doctrine: each recommendation should be specific enough to approve as written.
- **Answers become background work.** Once a decision settles, its local work goes to a background worker so the next question comes straight away. Cognition's [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents) shows parallel workers clash when they lack upstream decisions, and Anthropic's [multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) finds parallelism suits independent work, not heavily dependent work. So briefs carry the decision and rationale, dependent work waits for its prerequisites, and each set of files has one owner (the partitioning advice in Claude Code's [agent docs](https://code.claude.com/docs/en/agents)). Workers report blockers as queue items between decisions rather than interrupting.
- **Local work only.** Answering a decision authorises reversible local work such as edits and drafts. Posting replies, merging, or publishing still needs explicit authority.

## Iterating

- Test on a real PR with a mix of trivial and genuine review comments. Check the trivial ones are filtered out and each queued card stands on its own without opening the source.
- Mention a doubt that no source raises (for example, "I'm unsure the approach is right") and check that it reaches the queue.
- Settle a decision that needs a code change and check the next question arrives before that change finishes, the worker doesn't touch files another worker owns, and the final recap reports its result.
- Check that a source with no real decisions gets "nothing needs you" rather than a manufactured question.
