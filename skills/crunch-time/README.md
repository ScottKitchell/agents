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
- **The page opens itself.** The user asked for the page by invoking the skill, so a click to reach it is wasted. It opens once, because reopening on each update would pull focus from someone answering.
- **Title and decisions only.** No summary, index, or work log: they go unread and make the page look busy. Progress goes in chat.
- **Draft, then send.** Answers stay editable until the user sends them, in one batch or several. This borrows from [GitHub's pending review comments](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request), and saves the agent reacting to each click.
- **A text box on every decision.** LangChain's [agent inbox](https://www.langchain.com/blog/introducing-ambient-agents) separates approving from answering and giving feedback. Here one card takes all of them. The box belongs to the "Something else" option, so each decision has exactly one answer: a listed option, or the user's own words to qualify one, propose another, or ask a question.
- **"Decide later" is always there**, like snooze in [Linear's triage](https://linear.app/docs/triage), so no choice is forced.
- **Nothing is preselected, and there is no "accept all" button.** The recommendation is labelled but the user still picks. In a [199-person study](https://arxiv.org/abs/2102.09692), interfaces that made people think first reduced over-reliance on wrong AI suggestions, though people liked them less. The clear actions share one approval, which is where speed is safe.
- **Context stays visible.** Open decisions start expanded, because a hidden reason is easy to skip. Settled and deferred ones fold under their heading.
- **A settled decision keeps its place and its content.** Only the inputs change, to the result, so the user can find it and recall why. [GitHub's resolved conversations](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/commenting-on-a-pull-request) also collapse in place.
- **The header colour shows the state:** white while it's waiting, green once decided, yellow if deferred. The header also says so in words, so nothing depends on colour alone. The body stays white for reading.
- **Body text is 15px, supporting text 12 to 14px.** People read short explanations here and act on them, so it sits between the 14px that [Atlassian](https://atlassian.design/foundations/typography) and [Carbon](https://carbondesignsystem.com/elements/typography/type-sets/) use in product interfaces and the 16px they use for long reading. The text box is 16px on touch screens, because [iOS zooms in on anything smaller](https://www.learnui.design/blog/mobile-desktop-website-font-size-guidelines.html).
- **Each decision is a bordered card, not an alternating stripe.** A shared boundary makes mixed content read as [one group](https://www.nngroup.com/articles/common-region/). Stripes have been tested on [table rows](https://alistapart.com/article/zebrastripingmoredataforthecase/), not long sections, and full-width colour changes can look like the end of the page. The recommendation has no box of its own, because too many boxes add clutter.
- **The script enforces the core of a good decision.** It refuses a decision without context, a recommendation, two or more options with consequences, and exactly one recommended option. It also refuses a settled one whose answer is missing or uses an ID such as "A1", which means nothing on its own. It can't judge quality; `SKILL.md` covers that.
- **Approvable recommendations.** Modelled on [completed staff work](https://govleaders.org/completed-staff-work.htm): each recommendation should be specific enough to approve as written.
- **The user's head is a source.** Doubts they state, constraints revealed in their answers, and one closing "anything missed?" can all add decisions. This borrows the elicitation strength of Matt Pocock's `grill-me` without its exhaustive interview.
- **Workers are a lean, not a rule.** The page keeps the user moving even when the main agent is busy, so it does quick updates itself and hands over anything bigger. Sessions are preferred because the user can open them. Saying that invoking the skill is the user's request matters in the Claude desktop app, which otherwise only starts sessions the user asked for in words.
- **Approval is explicit.** It comes from the wider task, the batch approval, or a decision answer, and covers only what it names. External changes such as pushing, posting, or merging must be named. The local page rejects requests from other websites, since an answer can approve work.
- **Codex uses the local page, not a visualization.** The page stays open beside the chat and updates in place, while each visualization update would appear lower in the chat. The cost is that the user may need to say "sent", because Codex doesn't document a background process waking the agent (checked December 2026).
- **Grok Build uses the local page, not a canvas.** A canvas button can open a new chat but can't message the one that made it (checked December 2026 in its bundled SDK).

## Iterating

After changing the template or script, build `assets/example.json`, then serve it and check:

- Choosing, writing an answer, unticking an action, clearing and sending each work, and the sent text matches what was picked.
- Clicking or typing in the text box chooses "Something else". Choosing another option or clearing keeps the text but doesn't send it.
- Saving a changed `decisions.json` reloads the page, keeps unsent answers, and flags the ones whose decision changed.
- Settled decisions fold in place, and opening one shows the same content with the result where the inputs were. A deferred one can still be answered.
- It reads well in light and dark, and at phone width.

Then run the skill on real sources and check:

- The page opens without a click, once, and updates don't open another copy.
- Someone who hasn't opened the sources can decide from the page alone, and visuals appear only where they help.
- Sending answers wakes the agent in the Claude app and Grok Build, and the agent updates the page once per batch. Where nothing can wake it, as may be the case in Codex, it tells the user to say "sent".
- A question in a written answer keeps that decision open and gets an answer on the page. A decision settled in chat shows as settled on the page.
- An answer to one decision revises the ones that depend on it.
- A clear but external action, such as merging, appears by name in the batch approval.
- A doubt no source raises, such as "I'm unsure the approach is right", becomes a decision.
- A source with no decisions gets a short summary and "anything missed?", not a manufactured decision.
- Discussion-only mode runs nothing.
