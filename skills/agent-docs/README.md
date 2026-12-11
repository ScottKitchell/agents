# agent-docs

One skill for writing and maintaining anything a coding agent reads: skills, `AGENTS.md`, rules, subagents, commands, and plugins. `SKILL.md` holds the rules shared by every doc type; `references/` holds the format details for each type, written to work in Claude Code, Codex, Grok Build, Antigravity, Claude Cowork, and ChatGPT.

## Why it exists

Agent-written docs drift into commentary, repetition, and generic advice that cost context without changing behaviour. Skill descriptions summarise the process instead of saying when to use the skill, and frontmatter such as author and invocation mode gets left undecided. Harness-specific skill creators also produce docs that only work in one agent. This replaces Anthropic's `skill-creator` with a lean, agent-agnostic alternative.

Design choices, from research in November 2026:

- One entry point with a reference per doc type, following Matt Pocock's [writing-for-agents](https://www.aihero.dev/skills-writing-for-agents).
- Keep instruction files short and limited to what the agent can't infer. Generated or bloated `AGENTS.md` files lowered task success and raised cost in 2026 studies ([summary](https://codex.danielvaughan.com/2026/07/27/do-auto-generated-agents-md-files-actually-help-codex-cli/)).
- Require verification steps, ask-the-human points, and gotchas placed where they apply. Their absence was the most common skill smell in a [survey of 238 SKILL.md files](https://codex.danielvaughan.com/2026/07/13/configuration-smells-agents-md-skill-md-codex-cli-detection-remediation-lint-leakage-context-bloat/).
- Gotcha lists for step-less skills, growing docs from observed failures, config and saved data outside the skill folder, and importable helper scripts follow Anthropic's [How we use skills](https://claude.com/blog/lessons-from-building-claude-code-how-we-use-skills).
- Manual-only skills need three adapters, because Codex ignores `disable-model-invocation`.
- Every skill that can take input gets `argument-hint`, although only Claude Code (the `/` menu) and VS Code (the chat input placeholder) show it. It is additive: other harnesses ignore unknown fields. Checked in December 2026 against each harness's docs and the Codex source: Grok Build documents `name`, `description`, `paths`, `disable-model-invocation`, `icon`, `color`, and `metadata`; Antigravity only `name` and `description`; Codex reads no extra frontmatter, and its closest field, `interface.default_prompt` in `agents/openai.yaml`, is a full example prompt for the app's skill card rather than a hint, and would need an extra adapter file per skill.
- Invocation follows whose call it is to run the skill, not whether it has side effects. Anthropic recommends manual-only for side-effecting skills. OpenAI's skill-creator keeps them discoverable and confirms before the change, because a hidden skill gets improvised around. This takes the middle ground.
- Heavy, opinionated workflows get a third option, an opt-in gate: the skill stays automatic so plain requests find it, but its `SKILL.md` only decides whether to run the workflow and asks the user first. Manual-only hid these skills from the people who needed them, and plain automatic let them take over loosely related conversations.
- Skill guidance is opinionated rather than tabulated per harness: one set of rules that works everywhere (portable frontmatter only, "the user's request" instead of `$ARGUMENTS`, key rules near the top, state in a file for long workflows), with harness specifics only where a behaviour can't be expressed portably, such as the manual-only adapters. Prompted by reviewing [sorrycc/skills](https://github.com/sorrycc/skills) `create-skill` (December 2026), which copies Claude Code's field list, and checked against each harness's docs and the Codex and Grok Build source. Codex reads only `name`, `description`, and `metadata.short-description`, substitutes no arguments, and drops a skill after the turn it was used in; only Claude Code runs `` !`cmd` ``. Branch-only guidance (invocation setup, scripts and saved data) sits in its own reference so creating or editing an ordinary skill loads only `skills.md`.
- Tool names may appear in a doc's body as cross-harness examples with a fallback. A purely generic instruction like "prefer separate sessions" can lose to the subagent tool the agent already had loaded, while naming one harness's tool alone would strand the others.
- Turn enforceable rules and recurring mistakes into checks, then delete the prose, and confirm in with/without runs which references the agent actually opens. From a widely shared December 2026 prompt for auditing agent-facing text; its small-sample ablation design was left to `agent-evals`, whose intervals handle noise better.

## Iterating

- Harness formats change every few months. Each reference has a "Current docs" list; re-check those links and update the "Checked" date.
- Test a change by asking a fresh agent session to create or trim a skill and an `AGENTS.md`, with and without the skill, then compare the results.
- Apply the skill to itself: every change should leave it no longer than it needs to be.
