# Skill invocation

Setup for the two non-automatic modes in [skills.md](skills.md#invocation).

## Opt-in gate

Make `SKILL.md` only the gate, and move the workflow into `WORKFLOW.md` at the skill root. Keep the description an ordinary automatic trigger. The gate checks these in order and acts on the first that applies:

1. The user asked for the skill by name or command: run it.
2. The user already opted in for this area: run it. Name where to look (the skill's own record or state file, project instructions, agent memory). Count only a recorded choice to use the skill, not an earlier session on the topic.
3. No one can answer, as in a scheduled or automated run: work without the skill.
4. Otherwise, offer it in one or two sentences: what it would do here and what it asks of the user. Offer before starting when the skill's job is the main request, or at the end when it's incidental. On no, work without it and don't offer it again for that topic this session.

Check that an explicit request runs the workflow without asking, a plain request gets one offer, and a declined offer isn't repeated.

## Manual-only

Set all three, because each harness honours a different one:

1. `disable-model-invocation: true` in the frontmatter (Claude Code, Grok Build, Antigravity).
2. `agents/openai.yaml` for Codex, which ignores that flag:

   ```yaml
   policy:
     allow_implicit_invocation: false
   ```

3. A description ending "Use only when the user explicitly invokes this skill." for everything else.

If the skill takes input, add `argument-hint` (such as `argument-hint: "[topic]"`) so the `/` menu shows what to type. Remove `disable-model-invocation` from copies uploaded to claude.ai or the Claude API, which reject it.
