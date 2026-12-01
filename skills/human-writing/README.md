# human-writing

Makes prose for people purposeful, clear, and natural. Targets the writing habits that late-2026 frontier models still get wrong instead of teaching general writing basics they already handle.

## Why it exists

Frontier models have largely dropped older tells like em-dash overuse, heavy markdown formatting, and 2023–24 slop vocabulary, and default to shorter, more direct drafts. What still breaks across Opus 5.5, GPT-6.2 Sol, and Grok 4.7 is deeper:

- **Evaluative filler and importance flagging** instead of concrete facts and stakes (e.g. rating adjectives, superlatives, and phrases that tell the reader something matters).
- **Mannered prose and rhetorical scaffolding** (metaphor where literal wording works, contrast frames, rule-of-three padding, invented jargon, summary wrap-ups).
- **False certainty and consensus drift** (sounding sure when guessing, inventing anecdotes or guarantees, flattening a clear point of view into safe balance).
- **Voice and edit drift** (rewriting working drafts instead of making targeted edits, losing point of view, or defaulting to activity logs and generic templates).

The skill names structural patterns rather than specific banned words, because naming forbidden phrases primes models to emit them and word lists go stale every release. Its craft rules deliberately overlap the style section of `AGENTS.global.md` so the skill works standalone.

## Structure

Everything lives in `SKILL.md`. An earlier version split task guidance across five `references/` files (messages, documents, overviews, review comments, product copy); most of that guidance was textbook writing advice current models already follow, so the remaining task-specific traps were folded into one short section to save context and an extra file read on every run.

Specialist skills retain ownership of workflows, required content, and formats. This skill applies to the prose inside them.

## Iterating

- Run the suite in `evals/` (see its README) before and after changes. Compare real drafts with and without the skill. Shorter is useful only when nothing necessary is lost.
- Cover an async request, a standalone guide, a change overview, a review comment, an interface error, and marketing copy, plus an essay opening and a sensitive message so directness does not become a rigid template.
- Check specialist formats stay intact, and test code-only work, analysis without a writing deliverable, and verbatim transcription as near misses for activation.
- When a model upgrade fixes a failure mode, delete the rule rather than letting the skill accumulate history.
