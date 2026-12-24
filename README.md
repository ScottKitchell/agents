# Agents

Skills and instructions I use to work with AI agents in a way that makes me more skilled over time, not less.

By default, AI produces slop. If you're not careful, it turns your thinking to slop too. This repo is my attempt to prevent that for myself and anyone else who finds it useful. Each resource pushes the agent to think clearly, explain its reasoning, and leave you understanding more than when you started.

Everything here is agent-agnostic. It should work in Claude Code, Codex, Grok Build (previously Cursor), Google Antigravity, or any harness that reads `SKILL.md` and `AGENTS.md`.

## Skills

| Skill | What it does |
| --- | --- |
| [agent-docs](skills/agent-docs/SKILL.md) | Writes and maintains skills, `AGENTS.md`, subagents, commands, and plugins so they stay lean, focused, and work across Claude Code, Codex, Grok Build, and Antigravity. |
| [agent-evals](skills/agent-evals/SKILL.md) | Designs, runs, and maintains evals for skills, instruction files, prompts, and agentic workflows, sized to the risk: builds cases from real outputs you label, prefers code checks, validates any LLM judge against your labels, and reports gaps with cost so the next fix is obvious. Pairs with `agent-docs`. |
| [concept-driven-design](skills/concept-driven-design/SKILL.md) | Keeps planning, code, architecture, and product UI organised around a small set of named concepts, so product, code, tests, and vocabulary tell one story. |
| [create-demo](skills/create-demo/SKILL.md) | Plans and creates internal demos: a focused story and the slides, docs, or posts to present it. |
| [creative-problem-solve](skills/creative-problem-solve/SKILL.md) | Finds fresh, non-obvious solutions when you're stuck or the obvious ones keep failing. |
| [expert-opinions](skills/expert-opinions/SKILL.md) | Finds external evidence and practitioner experience that can clarify a decision, surface a better option, or challenge an assumption. Uses what it learns to make the call and keep working. |
| [get-me-up-to-speed](skills/get-me-up-to-speed/SKILL.md) | Gets you up to speed on an unfamiliar problem, someone's work, or a whole topic: gauges what you need and already know, then teaches only the gap along a short top-down route with the right vocabulary, where every checkpoint lets you go deeper or stop. Teaches without acting unless you ask. Only runs when you ask for it. |
| [human-writing](skills/human-writing/SKILL.md) | Makes writing purposeful, clear, and natural, with focused guidance for messages, documents, overviews, review comments, and product or marketing copy. |
| [next-fucking-level](skills/next-fucking-level/SKILL.md) | Uses deep research, empathy, and exacting editing to make a reader, listener, or viewer feel seen, understood, wanted, cared for, and excited. Agrees the brief and creative direction with you. Only runs when you ask for it. |
| [crunch-time](skills/crunch-time/SKILL.md) | Clears tickets, tasks, PR reviews, feedback, or notes fast: puts every decision that needs your judgement on one interactive page, each with context and a recommendation, and gets the clear actions done after one batch approval. Works as a Claude artifact, or a local web page in other agents. Only runs when you ask for it. |
| [note](skills/note/SKILL.md) | Distils an idea to a short point that keeps your key phrases, adds it to a document you choose, then returns to what you were doing. Asks where once and remembers. |
| [strategy](skills/strategy/SKILL.md) | Helps you make a one-off strategic decision or build a company, team, or personal strategy across sessions. Researches options, challenges assumptions and gives a recommendation. Ongoing work keeps a record and a single-page overview so you can share the reasoning and pick up where you left off. |
| [user-interviewing](skills/user-interviewing/SKILL.md) | Plans, refines, and analyses user interviews so they reach users' real motivations, especially emotional ones, without bias. Bolds each bias it spots, asks you to find it first so your own eye improves, and keeps every insight tied to its evidence and counter-evidence. |
| [what-would-scott-do](skills/what-would-scott-do/SKILL.md) | Pressure-tests a plan, design, PR, or message with the questions I habitually ask (one target person, ambition, honest emotional design, externalities, simplify, concepts, automation, verification), then suggests ideas and next steps, checking what I've already said on the topic first. Only runs when you ask for it. |

Each skill's `README.md` explains why it exists, the research behind it, and how to test changes. Agents never load it.

`crunch-time`, `get-me-up-to-speed`, `next-fucking-level`, and `what-would-scott-do` are manual-only. Their descriptions say so for any agent, but a description is only a hint, so each also carries thin adapters that switch off automatic selection: `disable-model-invocation: true` in the `SKILL.md` frontmatter (Claude Code, Grok Build, and Antigravity) and `agents/openai.yaml` with `allow_implicit_invocation: false` (Codex).

## Other resources

- [AGENTS.global.md](AGENTS.global.md): my global agent instructions, covering guiding principles, shared language, pushback, and writing style.
- [concept-driven-design/](concept-driven-design/): the longer write-up of Concept-Driven Design, plus draft blog posts about it.
- [difference/](difference/difference.md): Difference, a cross-domain lens for strategy and planning that reads every action as the gap between two situations, with detail that sharpens as you get closer.
- [subagents/search-engine/](subagents/search-engine/): a factual search subagent returning source-grounded answers, ranked evidence, and explicit gaps, with adaptive search depth and setup for Grok Build, Claude Code, and Codex.
- [AGENTS.md](AGENTS.md): rules for agents working in this repo.
- [scripts/check.mjs](scripts/check.mjs): checks the repo's mechanical rules (skill frontmatter, manual-only adapters, no Claude-only placeholders in skills, README listing, links, no vendor-specific config). Run it with `node scripts/check.mjs`; CI runs it on every push.

## Installing

Install the skills globally with the [`skills` CLI](https://github.com/vercel-labs/skills) (Node.js 22.20 or later). It asks which skills and agents you want:

```bash
npx skills add ScottKitchell/agents -g
```

Add `--skill <skill-name>` to install a single skill, and run `npx skills update` to pull in later changes.

To use the global instructions, symlink `~/.codex/AGENTS.md` (Codex), `~/.claude/CLAUDE.md` (Claude Code), and `~/.gemini/AGENTS.md` (Antigravity) to `AGENTS.global.md`. Grok Build's Terminal UI reads `~/.claude/CLAUDE.md` by default; its Agents Window keeps User Rules in its settings, so copy them there by hand.

For personal instructions in one repository, add an `AGENTS.local.md` to its root and list that name in your global gitignore. The global instructions tell agents to read it alongside the committed `AGENTS.md`.
