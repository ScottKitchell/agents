# crunch-time

Clears tickets, tasks, PR reviews, feedback, notes and threads fast. It puts every decision that needs the user's judgement on one interactive page, each with context and a recommendation, and gets the approved actions done while they decide. Manual-only, so it runs only when invoked.

## Why it exists

Agents either ask the user about everything or decide everything themselves. Reviews and feedback mix clear fixes, settled questions, and duplicates with a few real trade-offs. This skill does the investigation and sorting so the user spends attention only on decisions, never gets a question without a recommendation, and can move through them at their own pace.

## How the parts fit

- `SKILL.md`: how to sort sources, what a good decision contains, and how to handle answers. The same in every harness.
- `references/page.md`: the data format, and how to show and update the page in each harness.
- `assets/page.html`: the one page template. It draws the decisions and collects the answers. Only the last step, sending, differs by harness.
- `scripts/page.mjs`: checks the decisions file, builds the page, and serves it locally.
- `assets/example.json`: a complete decisions file to copy from.

Every harness gets the same page and the same answer text:

| Harness | Page | How answers reach the agent |
| --- | --- | --- |
| Claude app and Claude Code | Artifact | A comment sent to Claude, which starts its next turn |
| Codex, Grok Build, Antigravity, CLIs | Local web page | A line of output that the agent watches, and a file it reads each turn |
| Anything else | Any of the above, or chat | Copy answers, then paste |

## Design choices

- **Decisions and actions are separate concepts.** Every finding becomes a decision (credible alternatives, needs judgement), an action (clear course, needs only approval), or nothing. Separating judgement from approval means a large but obvious change, such as a merge, never masquerades as a decision.
- **All decisions at once.** The user can see the whole load, start anywhere, and answer related decisions together. Research on choosing between options found people pick better when they see the options [together rather than one by one](https://eprints.whiterose.ac.uk/114873/). That is about options within one decision, so it supports showing each decision's options side by side. No study was found on showing many separate decisions at once; that part is a preference to revisit from real use.
- **Draft, then send.** Answers stay editable until the user sends them, in one batch or several. This borrows from [GitHub's pending review comments](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request), and saves the agent reacting to each click.
- **A text box on every decision.** LangChain's [agent inbox](https://www.langchain.com/blog/introducing-ambient-agents) separates approving from answering and giving feedback. Here one card takes all of them: pick an option, qualify it, or ask a question without choosing.
- **"Decide later" is always there**, like snooze in [Linear's triage](https://linear.app/docs/triage), so no choice is forced.
- **Nothing is preselected, and there is no "accept all" button.** The recommendation is labelled but the user still picks. In a [199-person study](https://arxiv.org/abs/2102.09692), interfaces that made people think first reduced over-reliance on wrong AI suggestions, though people liked them less. The clear actions share one approval, which is where speed is safe.
- **Context stays visible.** Open decisions are never collapsed, because a hidden reason is easy to skip. Only settled and deferred ones fold away.
- **The script enforces the core of a good decision.** It refuses an open decision without context, a recommendation, two or more options with consequences, and exactly one recommended option. It can't judge quality; `SKILL.md` covers that.
- **Approvable recommendations.** Modelled on [completed staff work](https://govleaders.org/completed-staff-work.htm): each recommendation should be specific enough to approve as written.
- **The user's head is a source.** Doubts they state, constraints revealed in their answers, and one closing "anything missed?" can all add decisions. This borrows the elicitation strength of Matt Pocock's `grill-me` without its exhaustive interview.
- **Workers are a lean, not a rule.** The page keeps the user moving even when the main agent is busy, so it does quick updates itself and hands over anything bigger. Sessions are preferred because the user can open them. Saying that invoking the skill is the user's request matters in the Claude desktop app, which otherwise only starts sessions the user asked for in words.
- **Approval is explicit.** It comes from the wider task, the batch approval, or a decision answer, and covers only what it names. External changes such as pushing, posting, or merging must be named. The local page rejects requests from other websites, since an answer can approve work.
- **Codex uses the local page, not a visualization.** The page stays open beside the chat and updates in place, while each visualization update would appear lower in the chat. The cost is that the user may need to say "sent", because Codex doesn't document a background process waking the agent (checked December 2026).
- **Grok Build uses the local page, not a canvas.** A canvas button can open a new chat but can't message the one that made it (checked December 2026 in its bundled SDK).

## Iterating

After changing the template or script, build `assets/example.json`, then serve it and check:

- Choosing, adding a note, unticking an action, clearing and sending each work, and the sent text matches what was picked.
- Saving a changed `decisions.json` reloads the page, keeps unsent answers, and flags the ones whose decision changed.
- It reads well in light and dark, and at phone width.

Then run the skill on real sources and check:

- Someone who hasn't opened the sources can decide from the page alone, and visuals appear only where they help.
- Sending answers wakes the agent in the Claude app and Grok Build, and the agent updates the page once per batch. Where nothing can wake it, as may be the case in Codex, it tells the user to say "sent".
- A question in a note keeps that decision open and gets an answer on the page. A decision settled in chat shows as settled on the page.
- An answer to one decision revises the ones that depend on it.
- A clear but external action, such as merging, appears by name in the batch approval.
- A doubt no source raises, such as "I'm unsure the approach is right", becomes a decision.
- A source with no decisions gets a short summary and "anything missed?", not a manufactured decision.
- Discussion-only mode runs nothing.
