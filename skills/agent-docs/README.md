# agent-docs

One skill for writing and maintaining anything a coding agent reads: skills, `AGENTS.md`, rules, subagents, commands, and plugins. `SKILL.md` holds the rules shared by every doc type; `references/` holds the format details for each type and each harness (Claude Code, Codex, Grok Build, which was previously Cursor, and Antigravity).

## Why it exists

Agent-written docs drift into commentary, repetition, and generic advice that cost context without changing behaviour. Skill descriptions summarise the process instead of saying when to use the skill, and frontmatter such as author and invocation mode gets left undecided. Harness-specific skill creators also produce docs that only work in one agent. This replaces Anthropic's `skill-creator` with a lean, agent-agnostic alternative.

Design choices, from research in November 2026:

- One entry point with a reference per doc type, following Matt Pocock's [writing-for-agents](https://www.aihero.dev/skills-writing-for-agents).
- Keep instruction files short and limited to what the agent can't infer. Generated or bloated `AGENTS.md` files lowered task success and raised cost in 2026 studies ([summary](https://codex.danielvaughan.com/2026/07/27/do-auto-generated-agents-md-files-actually-help-codex-cli/)).
- Require verification steps, ask-the-human points, and gotchas placed where they apply. Their absence was the most common skill smell in a [survey of 238 SKILL.md files](https://codex.danielvaughan.com/2026/07/13/configuration-smells-agents-md-skill-md-codex-cli-detection-remediation-lint-leakage-context-bloat/).
- Gotcha lists for step-less skills, growing docs from observed failures, config and saved data outside the skill folder, and importable helper scripts follow Anthropic's [How we use skills](https://claude.com/blog/lessons-from-building-claude-code-how-we-use-skills).
- Manual-only skills need three adapters, because Codex ignores `disable-model-invocation`.
- Invocation follows whose call it is to run the skill, not whether it has side effects. Anthropic recommends manual-only for side-effecting skills. OpenAI's skill-creator keeps them discoverable and confirms before the change, because a hidden skill gets improvised around. This takes the middle ground.
- Heavy, opinionated workflows get a third option, an opt-in gate: the skill stays automatic so plain requests find it, but its `SKILL.md` only decides whether to run the workflow and asks the user first. Manual-only hid these skills from the people who needed them, and plain automatic let them take over loosely related conversations.
- Harness-only frontmatter, argument substitution, and context lifecycle are tabulated per harness instead of copied from one vendor's docs. Prompted by reviewing [sorrycc/skills](https://github.com/sorrycc/skills) `create-skill` (December 2026), which copies Claude Code's field list and is already partly stale, and checked against Claude Code's docs, the Codex and Grok Build source, and search results quoting Antigravity's docs (its docs site was unreachable). Key findings: Codex reads only `name`, `description`, and `metadata.short-description`, substitutes no arguments, and drops a skill after the turn it was used in. Grok Build substitutes `$ARGUMENTS` like Claude Code. Only Claude Code runs `` !`cmd` `` or forks a skill. So portable skills refer to "the user's request" and keep critical rules near the top. Their terse, prompt-like bodies work because every skill there is a manual-only command; this skill keeps second-person instructions, which also work when an agent loads a skill mid-task.
- Turn enforceable rules and recurring mistakes into checks, then delete the prose, and confirm in with/without runs which references the agent actually opens. From a widely shared December 2026 prompt for auditing agent-facing text; its small-sample ablation design was left to `agent-evals`, whose intervals handle noise better.

## Iterating

- Harness formats change every few months. Each reference has a "Current docs" list; re-check those links and update the "Checked" date.
- Test a change by asking a fresh agent session to create or trim a skill and an `AGENTS.md`, with and without the skill, then compare the results.
- Apply the skill to itself: every change should leave it no longer than it needs to be.
