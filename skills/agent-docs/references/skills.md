# Skills

Checked in December 2026 against each harness's docs, plus the Codex and Grok Build source code. Re-check the links at the end if this is more than a few months old.

Claude Code, Codex, Grok Build (previously Cursor), and Google Antigravity all read the open [Agent Skills format](https://agentskills.io/specification). Write to it. Every harness ignores frontmatter keys it doesn't know, so a harness-only field is safe to add as long as the skill still works without it.

Grok Build has two surfaces that differ in places: the Agents Window (the former Cursor app) and the Terminal UI (`grok`). The tables below name the surface where they differ.

## Layout

```
skill-name/
├── SKILL.md            # Required
├── WORKFLOW.md         # Opt-in gate only: the workflow behind the gate
├── references/         # Docs loaded only when SKILL.md points to them
├── scripts/            # Code the agent runs or imports
├── assets/             # Templates and data the output uses
├── agents/openai.yaml  # Codex adapter, only when needed
└── README.md           # For maintainers; never loaded by the agent
```

- Keep `SKILL.md` well under 500 lines. Most good skills are under 100.
- Move content that only one branch of the task needs into `references/`, one level deep, with a pointer that says when to read it.
- Add a script when a step must be exact or repeatable, or when the agent would otherwise rewrite the same boilerplate every run. Small helper functions the agent can import and combine let it write its own scripts for the task. Reference scripts by path relative to the skill root.
- Make every script optional. Chat apps run skills only with code execution on, and often without network access: Claude Cowork and claude.ai need code execution enabled, Team and Enterprise plans start with network access off, and the Claude API has none. Next to each script call, say in a line what the script does, so the agent can do the step by hand or tell the user what's missing. List required CLIs, packages, and network access in `compatibility`.
- Put everything about the skill, as opposed to instructions for the agent, in `README.md`: what the skill is, the problem it solves, and how to iterate on it (scripts, evals, how to test a change). Keep it short. `SKILL.md` never points to it, and nothing the agent needs lives only there. Use no other meta files (no `SPEC.md`, changelog, or sources file); fold them into the README.
- Install locations differ by harness. Codex, Grok Build, and Antigravity read `.agents/skills/` in the project. Claude Code reads `.claude/skills/`. Personal skills live in `~/.agents/skills/` (Codex, Grok Build), `~/.claude/skills/` (Claude Code), and `~/.gemini/config/skills/` (Antigravity). Follow the host repo's install convention rather than copying folders by hand.

## Frontmatter

Always set these:

```yaml
---
name: skill-name
description: What it is. Use when ...
metadata:
  author: owner-name
---
```

- `name`: lowercase letters, digits, and single hyphens, at most 64 characters, matching the folder name.
- `metadata.author`: the person or organisation that owns the skill. Use the repository owner or git user name; ask once if neither is clear. Keep it under `metadata`, because some uploaders reject unknown top-level keys.
- Invocation: decide it explicitly for every skill (see below).

Add other fields only when they change behaviour. Support differs by harness:

| Field | Claude Code | Codex | Grok Build | Antigravity | Use it when |
| --- | --- | --- | --- | --- | --- |
| `disable-model-invocation` | Yes | No (use `agents/openai.yaml`) | Yes | Yes | The skill is manual-only (see [Manual-only](#manual-only)). |
| `paths` | Yes | No | Yes | No | An automatic skill only matters for some files. Elsewhere it activates by description alone, so keep the description specific too. |
| `compatibility` | Ignored | Ignored | Terminal UI | Yes | The skill needs a CLI, network access, or an OS. It's in the spec, so keep it accurate. |
| `argument-hint` | Yes | No | Terminal UI | No | A manual-only skill takes input. It only adds autocomplete text, so it's always safe. |
| `allowed-tools` | Yes | No | Terminal UI | No | Pre-approving narrow commands, such as `Bash(git status *)`. The spec marks it experimental. |
| `model`, `effort` | Yes | No | Terminal UI | No | The skill truly needs a different model or effort. Other harnesses run it with the session's settings. |
| `user-invocable: false` | Yes | No | Terminal UI | No | Background knowledge that shouldn't appear in the `/` menu. |
| `when_to_use` | Yes | No | Terminal UI (also `when-to-use`) | No | Never. Most harnesses drop it, so put trigger words in `description`. |
| `arguments` (named) | Yes | No | No | No | Never in a portable skill (see [Arguments](#arguments-and-substitutions)). |
| `context: fork`, `agent`, `background` | Yes | No | No | No | Never in a portable skill. Use a subagent file instead (see [subagents.md](subagents.md)). |
| `hooks`, `shell` | Yes | No | No | No | Only for a Claude-only skill. Prefer a repo hook or a script step. |

Codex reads only `name`, `description`, and `metadata.short-description` from the frontmatter. Its other settings live in `agents/openai.yaml`. Grok Build's Agents Window documents only `name`, `description`, `paths`, `disable-model-invocation`, `metadata`, and its own `icon` and `color`.

### Arguments and substitutions

How a user runs a skill by name, and what happens to text typed after the name:

| Harness | Explicit run | Substitution |
| --- | --- | --- |
| Claude Code | `/skill-name args` | `$ARGUMENTS`, `$ARGUMENTS[N]`, `$N`, named `$arg`, `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`, `${CLAUDE_SESSION_ID}`. With no placeholder, it appends `ARGUMENTS: <input>`. |
| Grok Build | `/skill-name args` | Terminal UI: `$ARGUMENTS`, `$ARGUMENTS[N]`, `$N`, `${SKILL_DIR}`, `${CLAUDE_SKILL_DIR}`, and with no placeholder it appends `**ARGUMENTS:** <input>`. Agents Window: none documented. |
| Codex | `/skills`, or mention `$skill-name` in a message | None. Placeholders reach the model as literal text. |
| Antigravity | `/skill-name`, or name the skill in a message | None. Its Claude Code import rewrites `$ARGUMENTS` and `$1` into plain instructions. |

- Refer to the input as "the user's request" instead of using `$ARGUMENTS`. Claude Code and Grok Build's Terminal UI append the input anyway, and the other harnesses already have it in the conversation.
- Reference bundled files by paths relative to the skill root. Every harness resolves them from the `SKILL.md` directory, so `${CLAUDE_SKILL_DIR}` is rarely needed.
- `` !`command` `` (and the fenced ` ```! ` form) runs a shell command before the skill loads, in Claude Code only. Other harnesses show the literal text, and in Claude Code a failing command aborts the whole skill. Write a step that runs the command instead.

## Invocation

Decide whose call it is to run the skill. Keep an existing skill's choice unless the user asks to change it.

| Mode | Choose when | Setup |
| --- | --- | --- |
| Automatic | The agent would need it mid-task, even if it changes something | A confirmation in the body at the step that makes the change |
| Opt-in gate | The agent should find it from plain words, but it's heavy or opinionated enough that the user should choose it: a multi-session workflow, a persona, or a process that takes over the conversation | [Opt-in gate](#opt-in-gate) |
| Manual-only | Running it is the user's decision (deploying, releasing, committing, sending, anything whose timing only the user can judge), or it's used so rarely that its always-loaded description isn't worth the context | [Manual-only](#manual-only) |

If an automatic skill misfires on loosely related tasks, sharpen the description first ("Use when", "Not for"), then gate it, and make it manual-only only if both fail.

If the choice isn't obvious, ask the user and give them the trade-off. A gate keeps the skill findable but costs the user one question. Manual-only removes the description from every session's context and stops unprompted runs, but the agent can't find the skill when the user asks for the work in plain words, and it will improvise without it.

### Opt-in gate

Make `SKILL.md` only the gate, and move the workflow into `WORKFLOW.md` at the skill root. The gate checks these in order and acts on the first that applies:

1. The user asked for the skill by name or command: run it.
2. The user already opted in for this area: run it. Look in the skill's own record or state file, project instructions, and agent memory, and name where to look. Count it only when it records the user's choice to use the skill, not merely an earlier session on the topic.
3. No one can answer, as in a scheduled or automated run: work without the skill.
4. Otherwise, offer it in one or two sentences: what it would do here and what it asks of the user. When the skill's job is the main request, offer before starting. When it's incidental, do the task normally and offer at the end. On yes, run it. On no, work without it and don't offer it again for that topic this session.

Keep the description an ordinary automatic trigger. The gate, not the description, decides whether the workflow runs.

### Manual-only

Set all three of these, because each harness honours a different one:

1. `disable-model-invocation: true` in the frontmatter (Claude Code, Grok Build, Antigravity).
2. `agents/openai.yaml` (Codex ignores the frontmatter flag):

   ```yaml
   policy:
     allow_implicit_invocation: false
   ```

3. A description that ends with "Use only when the user explicitly invokes this skill." (for harnesses that support neither).

If the skill takes input, also add `argument-hint` so the `/` menu shows what to type.

Uploads to claude.ai and the Claude Skills API reject `disable-model-invocation`. Remove it from copies sent there.

## Description

The description is the trigger. Harnesses load every skill's description into every session, decide from it alone whether to load the skill, and shorten or drop descriptions when they exceed their budget. It says what the skill is and when to use it, nothing else.

- Lead with what the skill is or does, in plain words, then "Use when …" with the situations and words a user would actually use.
- Add "Not for …" only to separate it from a neighbouring skill that would otherwise compete.
- Leave out the process, steps, principles, and output format. The body holds those.
- Write it in the third person ("Turns …", not "I can help …" or "Use this to …"). It's inserted into the system prompt, where a shifting point of view hurts selection.
- Keep it to one to three sentences, ideally under 300 characters. 1,024 characters is a hard limit: the spec, claude.ai, and Antigravity's plugin validator reject longer descriptions, and Grok Build truncates them. When the skills list gets long, harnesses shorten it further. Claude Code truncates each `description` plus `when_to_use` at 1,536 characters. Codex gives the whole list about 2% of the context window, then trims descriptions and drops skills. Antigravity shares a 20,000-token budget across skills, subagents, workflows, and MCP tools, and strips the descriptions of the largest entries first.

Weak: `Uses a three-pass method to analyse PR feedback, cluster themes, then rank them by impact.`
Strong: `Turns PR review comments into a ranked list of changes to make. Use when asked to triage, summarise, or act on review feedback.`

## Body

The body loads only after the skill triggers, so it starts with the work.

- Skip introductions, "Overview", "When to use this skill", and any statement about what the skill is. The description already did that.
- Prescribe as much as the task needs. Give ordered steps when there's a known best sequence, order matters, or results must be consistent across runs, and use a script where a step must be exact. Where the right approach depends on the situation, state the outcome and the criteria for choosing instead. Either way, include a verification step and the point where the agent should ask the user.
- Harnesses keep a skill in context differently, so put the rules that matter most near the top and don't rely on the body staying loaded for a long task:
  - Claude Code keeps the body in the conversation across turns without re-reading it, so write rules that should last the whole task as standing rules. After compaction, it re-attaches the first 5,000 tokens of each recently used skill, with a 25,000-token budget shared across skills. Older skills can drop out.
  - Codex tells the model to use a skill for the current turn and not to carry it into later turns unless the user mentions it again. After compaction it re-sends the skills list but not skill bodies; an [open issue](https://github.com/openai/codex/issues/32169) reports explicitly chosen skills being lost.
  - Grok Build's Terminal UI inlines at most the first 25,000 tokens of the body, and after compaction re-lists available skills without their bodies. The Agents Window keeps a skill loaded for the whole session only when it's used as a Custom Mode.
  - Antigravity reads files 800 lines or 45 KiB at a time, and truncates preloaded bodies after 24,000 bytes. It keeps loaded skills active through compaction.
  - For a multi-turn workflow, keep its state in a file the skill reads at each step, so it can resume after compaction or a new turn.
- Write for the class of task, not the run that inspired the skill: strip one-off file names, repos, and examples that won't generalise.

## Config and saved data

Installers replace the skill folder on update, so the skill must never write inside it while running.

- Keep per-user settings, such as account names, channels, and IDs, in a config file outside the skill folder, usually `~/.config/<skill-name>/`. Name the path in `SKILL.md`. If the file is missing or incomplete, ask the user, save the answers, and continue. Never guess a value.
- Keep anything a later run needs, such as run history or last results, outside the skill folder too, usually in an append-only log or JSON file under `~/.local/state/<skill-name>/`. Say when to read it and when to write it.
- Those paths only last on the user's own machine. In a cloud sandbox, such as Claude Cowork's cloud tasks or ChatGPT, the home folder is reset between sessions. Tell the agent to use them only when it can write somewhere that persists. Otherwise it asks the user where to keep the settings or record (a connected folder, project instructions, or memory), records that choice, and doesn't ask again in that session.

## Check

- Frontmatter parses, `name` matches the folder, and `description` is at most 1,024 characters.
- A portable skill has no `$ARGUMENTS`-style placeholders or `` !`command` `` lines, and every harness-only field passes the table in [Frontmatter](#frontmatter).
- The skill writes nothing inside its own folder while running.
- `metadata.author` is set, and the invocation decision is reflected in all three manual-only adapters (or none).
- If `skills-ref` is installed, `skills-ref validate <skill-dir>` passes.
- For automatic skills, check the description triggers on three realistic prompts and stays quiet on three near misses.
- For gated skills, also check that an explicit request runs the workflow without asking, a plain request gets one offer, and a declined offer isn't repeated.

## Current docs

- [Agent Skills specification](https://agentskills.io/specification)
- [Claude Code skills](https://code.claude.com/docs/en/skills)
- [Codex and ChatGPT skills](https://developers.openai.com/codex/skills), plus the [Codex source](https://github.com/openai/codex/tree/main/codex-rs/skills) (frontmatter parser, `agents/openai.yaml`, and [skills-list prompt](https://github.com/openai/codex/blob/main/codex-rs/ext/skills/src/catalog_prompt.rs))
- [Grok Build skills](https://docs.grok.com/build/agents-window/skills) (Agents Window) and the [Terminal UI guide](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md)
- [Antigravity skills](https://antigravity.google/docs/skills), [plugin skills](https://antigravity.google/docs/build-plugins), and [compaction](https://antigravity.google/docs/commands/compact)
