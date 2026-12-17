---
name: agent-docs
description: Writes and maintains documents that coding agents read, including skills, AGENTS.md and CLAUDE.md, rules, subagents, commands, and plugins. Use when creating, editing, reviewing, or trimming any of them.
argument-hint: '[skill, AGENTS.md, or other agent doc to write or review]'
metadata:
  author: ScottKitchell
---

# Agent Docs

Every line of an agent doc costs context each time it loads and competes for the agent's attention. Write only what changes what the agent does.

## Choose the doc type

| What the agent needs | Write | Read first |
| --- | --- | --- |
| Facts every session in a repo needs | `AGENTS.md` | [instructions.md](references/instructions.md) |
| Rules for one directory or file type | Nested `AGENTS.md`, or a skill scoped with `paths` | [instructions.md](references/instructions.md) |
| A procedure or knowledge needed for some tasks only | Skill | [skills.md](references/skills.md) |
| A workflow the user triggers by name (a command) | Manual-only skill | [skills.md](references/skills.md), then [skill-invocation.md](references/skill-invocation.md) |
| Work done in its own context window, returning a result | Subagent | [subagents.md](references/subagents.md) |
| Distribution of skills, subagents, hooks, or MCP servers as one install | Plugin | [plugins.md](references/plugins.md) |
| A rule that must always hold | A test, linter, hook, or permission, not prose | |

Read the matching reference before writing. Harness formats change every few months: when a reference disagrees with the harness's current docs, follow the docs and update the reference.

## Write

- Start from the agent's job: what it will be doing when it reads this, and what it gets wrong without it.
- Draft the smallest version first: the goal, the rule for choosing well, and the proof of done. Aim for about 150 words, then add a line only when you can name the failure it prevents. Workflows with real branches or state need more; the budget is there to make each addition earn its place.
- For judgement work, give the test that separates a good answer from a plausible one ("pick the design where each piece of state has one owner") instead of steps the model already knows.
- Include only what the agent can't infer from the code, the task, or its training: non-obvious conventions, constraints, traps, and how to verify the work.
- Leave out generic best practice, explanations of well-known concepts, summaries of code the agent can read, rules a linter enforces, background and rationale that don't change actions, and commentary about the doc itself (how it works, why it exists, its history). For a skill, that commentary goes in its `README.md`.
- Write imperative instructions. Say what to do; reserve "don't" for real traps. Long lists of prohibitions make agents timid.
- Use precise terms the model already knows instead of defining them.
- State what done looks like and how to check it, and require evidence before claiming success. Name the shortcut that would look finished but isn't, such as a convincing write-up nobody tested, and the evidence that rules it out.
- Keep the user growing and in control. When a doc has the agent do work for someone, say which decisions stay with them and what they should understand afterwards: the choice that mattered, why, and how to judge it next time. Build this into the work and the reply, sized to the task, rather than adding a lecture or a quiz.
- Say when to stop and ask the user, and what to ask. Otherwise agents guess. For workflows that retry or change external state, also say when to stop trying; approval for the task doesn't widen its scope or permissions.
- Put each gotcha at the step where it applies, not in a closing list. If the doc has no steps, such as a library or API reference, collect its gotchas in one list near the top.
- Keep one source of truth. Point to a file instead of copying it, and don't repeat a rule another loaded doc already states.
- Every pointer to another file says what it holds and when to read it.
- Keep content agent-agnostic. Describe actions ("ask the user", "search the codebase"), not one harness's tool names, paths, or syntax. When an agent would otherwise pick the wrong tool, state the action, then name tools only as examples that cover the supported harnesses or a fallback for the rest: "start a separate session, such as `start_session` in the Claude desktop app or a subagent thread in Codex; use a background subagent where neither exists." Put other unavoidable harness specifics, such as frontmatter fields, in thin adapter files.

## Cut

When reviewing or updating an agent doc, look for whole sections to delete before polishing sentences. Sort each instruction:

- Restates the code, types, or config, or the intended models follow it anyway from the task, repo, and other loaded instructions: delete it.
- A test, linter, type, hook, or script could enforce it: build the check, confirm it fails on a violation, then delete the line or replace it with a pointer to the check.
- Needs judgement: keep it, as short as it can be.

Revisit older workarounds when the model or harness changes.

Check the doc against everything else that loads with it: global instructions, `AGENTS.md`, and installed skills. Remove contradictions and overlaps. Overlapping skills trigger unpredictably.

## Update an existing doc

Read the whole doc and anything that points to it first. Keep what works, fix the specific failure, and look for a line to delete for each line you add. When a model or harness changes, expect deletions rather than additions. When the agent hits a mistake that could recur, first make it fail a check (test, linter, type, hook). Add a gotcha or fix the general instruction only when no check can catch it. Don't add a rule for a mistake that won't recur.

## Verify

1. Run the format checks in the reference for the doc type.
2. Read the doc as its reader would: a fresh agent with no conversation context, seeing only the description or pointer first. Confirm it would know when to load the doc and what to do next.
3. For docs that matter, run a real task in a fresh session with and without the doc, and run prompts that should and shouldn't trigger it. Give that session a realistic request and the doc, never the expected answer, the suspected bug, or your conclusions, and keep its output out of the working tree. Judge the outcome, not whether its wording matches yours. Check which referenced files the session actually opened: one never opened has a vague pointer or isn't needed. Keep the doc only where it changes the outcome. For a repeatable suite, use the `agent-evals` skill.
