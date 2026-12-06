# AGENTS.md, CLAUDE.md, and rules

Checked against harness docs in December 2026. Re-check the links at the end if this is more than a few months old.

These files load into every session, so every line is paid for on every task. Generated or bloated instruction files lower task success and raise cost; short, human-curated files help.

## Files

- `AGENTS.md` is canonical. Codex, Grok Build (previously Cursor), Claude Code (v2.1.277 and later), Google Antigravity, and most other agents read it. Don't add a project `CLAUDE.md` by default.
- Claude Code skips `AGENTS.md` whenever a `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists in the working directory or above it. If Claude needs extra lines, make `CLAUDE.md` import `@AGENTS.md` and add only those lines. An existing symlink or import is harmless and never loads twice.
- Claude Code doesn't read `AGENTS.override.md`, `AGENTS.local.md`, or anything under `.agents/`.
- Put rules for one area in a nested `AGENTS.md` in that directory. It loads only when the agent works there. Antigravity is the exception: it reads `AGENTS.md` only in the workspace folder and its parents, never in subfolders, so a rule every agent needs belongs at or above the folder people open.
- Codex caps combined project instructions at 32 KiB by default and truncates silently beyond that. Antigravity truncates each rule file at 24,000 bytes and shares a 20,000-token budget across always-on rules, replacing the largest with pointers.
- Global instructions live in `~/.codex/AGENTS.md` (Codex), `~/.claude/CLAUDE.md` (Claude Code, which has no global `AGENTS.md`), and `~/.gemini/AGENTS.md` (Antigravity, which keeps its config in `~/.gemini/`). Grok Build's Agents Window keeps User Rules in its settings; its Terminal UI reads `~/.grok/rules/*.md` and, by default, `~/.claude/CLAUDE.md`.
- Avoid harness-specific rule files. Each harness has its own (`.cursor/rules/*.mdc` for Grok Build's Agents Window, `.grok/rules/*.md` for its Terminal UI, `.agents/rules/*.md` with a `trigger` for Antigravity), and none reads the others' formats. Prefer a nested `AGENTS.md` or a skill with `paths` for anything shared.

## Include

- How to verify a change, when it isn't the obvious command.
- Non-obvious conventions, and decisions that depart from defaults.
- Constraints: files that are generated, areas to leave alone, operations that are expensive or need approval.
- Known traps.
- Pointers to deeper docs, each with one line on what it holds and when to read it.

## Leave out

- Project overviews, architecture summaries, and directory trees. The agent can read the code.
- Style rules a formatter or linter enforces. Point to the config, or run the tool in a hook.
- Generic best practice and anything the README already says.
- Procedures needed only for some tasks. Make them skills.
- Rules added after a single past mistake that no longer apply.

## Shape

- Keep the root file under about 150 lines, ideally under 100. Split by directory or into skills before it grows past that.
- Use short bullets under a few headings.
- Before adding a line, search for one that conflicts with or duplicates it.
- Never ship raw `/init` output. Treat it as a draft and delete everything the agent could discover itself.

## Check

- Root file is under about 150 lines, with no contradictions or duplicated rules.
- Every pointer says what the target holds and when to read it.
- Any project `CLAUDE.md` imports or symlinks `AGENTS.md`, never a divergent copy.

## Current docs

- [AGENTS.md](https://agents.md)
- [Claude Code memory and CLAUDE.md](https://code.claude.com/docs/en/memory)
- [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Grok Build rules](https://docs.grok.com/build/agents-window/rules) (Agents Window) and [Terminal UI rules](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/12-project-rules.md)
- [Antigravity rules](https://antigravity.google/docs/rules)
