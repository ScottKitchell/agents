# Skills

Write to the open [Agent Skills format](https://agentskills.io/specification). These rules make one skill work in Claude Code, Codex, Grok Build (previously Cursor), Google Antigravity, Claude Cowork, and ChatGPT. Checked in December 2026.

## Layout

```
skill-name/
├── SKILL.md            # Required
├── references/         # Loaded only when SKILL.md points to them
├── scripts/            # Code the agent runs or imports
├── assets/             # Templates and data the output uses
└── README.md           # For maintainers; never loaded by the agent
```

- Keep `SKILL.md` well under 500 lines. Most good skills are under 100.
- Move content that only one branch of the task needs into `references/`, one level deep, with a pointer that says when to read it.
- Reference bundled files by paths relative to the skill root.
- If the skill has scripts or keeps settings or history between runs, read [skill-scripts-and-data.md](skill-scripts-and-data.md).
- Put everything about the skill, as opposed to instructions for the agent, in a short `README.md`: what it is, the problem it solves, and how to iterate on it. `SKILL.md` never points to it. Use no other meta files (no `SPEC.md`, changelog, or sources file).
- Install it the way the host repo installs skills, not by copying folders by hand.

## Frontmatter

```yaml
---
name: skill-name
description: What it is. Use when ...
metadata:
  author: owner-name
---
```

- `name`: lowercase letters, digits, and single hyphens, at most 64 characters, matching the folder name.
- `metadata.author`: the person or organisation that owns the skill, from the repository owner or git user name. Ask once if neither is clear.
- `compatibility`: add it when the skill needs a CLI, package, network access, or OS.
- `argument-hint`: add it when a user could invoke the skill by name with input, as a short bracketed placeholder for what to type, such as `argument-hint: '[topic or question]'`.
- Add no other fields, except the invocation adapters below and `paths` to narrow an automatic skill to some files. Other harness-only fields (`model`, `allowed-tools`, `context`, `hooks`, `when_to_use`, named `arguments`) work in one or two harnesses and silently do nothing elsewhere.

## Invocation

Decide whose call it is to run the skill, and keep an existing skill's choice unless the user asks to change it.

| Mode | Choose when | Setup |
| --- | --- | --- |
| Automatic | The agent would need it mid-task, even if it changes something | Confirm with the user at the step that makes the change |
| Opt-in gate | Plain words should find it, but it's heavy or opinionated enough that the user should choose it: a multi-session workflow, a persona, a process that takes over the conversation | [skill-invocation.md](skill-invocation.md) |
| Manual-only | Running it is the user's decision (deploying, releasing, sending, anything whose timing only they can judge), or it's too rarely used to earn an always-loaded description | [skill-invocation.md](skill-invocation.md) |

If an automatic skill misfires on loosely related tasks, sharpen the description first, then gate it, and make it manual-only only if both fail. If the choice isn't obvious, ask the user: a gate costs them one question; manual-only saves context and stops unprompted runs, but plain requests can't find the skill.

## Description

The description is the trigger: it loads in every session, the agent picks the skill from it alone, and long lists get it shortened. Say what the skill is and when to use it, nothing else.

- Lead with what the skill is or does, then "Use when …" with the situations and words a user would actually use.
- Add "Not for …" only to separate it from a neighbouring skill.
- Leave out the process, steps, and output format.
- Write in the third person ("Turns …", not "I can help …").
- Keep it to one to three sentences, under 300 characters. If it won't fit, the description is describing the process or the skill does too much.

Weak: `Uses a three-pass method to analyse PR feedback, cluster themes, then rank them by impact.`
Strong: `Turns PR review comments into a ranked list of changes to make. Use when asked to triage, summarise, or act on review feedback.`

## Body

The body loads only after the skill triggers, so start with the work. Skip introductions, "Overview", and "When to use this skill".

- Prescribe as much as the task needs: ordered steps where order matters or results must be consistent, a script where a step must be exact, and outcome plus criteria where the approach depends on the situation. Always include a verification step and the point to ask the user.
- Define the reply: what it leads with, the evidence it shows, what the user needs to decide or learn from it, and what to leave out. The reply alone should be enough to act on.
- Put the rules that must hold for the whole task near the top. Agents may drop or truncate a skill body after a turn or a compaction.
- For a workflow longer than a few steps or turns, keep its state in a file and tell the agent to re-read `SKILL.md` and the state file before each step.
- Refer to input as "the user's request". Don't use `$ARGUMENTS`, `${CLAUDE_*}`, or `` !`command` ``: most harnesses show them as literal text.
- Write for the class of task, not the run that inspired the skill: strip one-off file names, repos, and examples.

## Check

- Frontmatter parses, `name` matches the folder, `metadata.author` is set, and `description` is at most 1,024 characters.
- No placeholders or harness-only fields beyond those allowed above.
- The invocation choice is set up as [skill-invocation.md](skill-invocation.md) describes.
- If `skills-ref` is installed, `skills-ref validate <skill-dir>` passes.
- The description triggers on three realistic prompts and stays quiet on three near misses.

## Current docs

- [Agent Skills specification](https://agentskills.io/specification)
- [Claude Code](https://code.claude.com/docs/en/skills), [Codex and ChatGPT](https://developers.openai.com/codex/skills), [Grok Build](https://docs.grok.com/build/agents-window/skills), [Antigravity](https://antigravity.google/docs/skills), and [VS Code](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) skills
