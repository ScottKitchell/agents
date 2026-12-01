# thoughts

Stops the agent treating "thoughts?" as a request to act. When asked for its view, it investigates and gives a considered opinion, then waits to be told to change anything.

## Why it exists

Coding agents lean towards action: asked what they think of an approach, they often start implementing it. Anthropic's prompting guidance names the same split and suggests telling the model not to jump into implementation unless clearly asked. Cursor's Ask mode and Claude Code's plan mode make the same separation at the harness level, but need switching on; this skill keys off the user's wording instead. Consulting's "diagnose before you prescribe" is the human version.

Design choices:

- **Automatic.** The trigger is plain words ("thoughts?"), so a manual-only skill would never fire when needed.
- **Investigating is allowed.** Reading code and researching make the view better; only changes wait.
- **Ends with a recommendation.** The agent proposes the next step or a few options, so the user can say "go" without a round trip.
- **Delegates depth.** It points to `expert-opinions` rather than restating how to research a decision.
- The name drops the question mark because skill names allow only lowercase letters, digits, and hyphens.

## Iterating

- Ask "thoughts?" about a plan or a piece of code and check the agent gives a view without editing anything.
- Ask "what do you think, then fix it" and check it acts.
- Check it doesn't fire on plain build or fix requests.
