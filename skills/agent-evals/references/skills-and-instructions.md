# Skills, Instructions, Subagents, and Prompts

The baseline for these artifacts is usually "the agent without it", and the main risk is that the artifact changes nothing, or costs more than it helps.

## Skill and subagent triggering

Test this when the artifact loads from its description, before testing its output: a skill that never fires can't help.

- Write about 10 inputs that should trigger it, in the words real users use, including indirect phrasings that never name the skill. Write about 10 near misses that shouldn't: neighbouring skills' territory and tasks that share keywords.
- These inputs are a separate set from the output-quality cases and don't count toward the tier's case count.
- Run each input 3 times in a fresh session with the artifact installed alongside the skills its users typically have, and only one copy of it. Detect firing from something observable: the harness's skill invocation in the transcript, or the agent reading the `SKILL.md`.
- Expect undertriggering. Agents skip skills for tasks they think they can do unaided, so very simple inputs may never trigger whatever the description says; don't count those as description failures.
- When tuning the description, iterate on 60% of the inputs and confirm on the other 40%.

## Skill output quality

- **Baseline:** no skill, unless you're testing a change, in which case a snapshot of the previous version. Run both arms on the same cases in the same round. If the author's personal instructions duplicate the skill, leave them out of both arms, or the skill's effect for other users is hidden. Most harnesses have a headless mode that skips user config; use it, and give the target arm the skill directly (for example, as an appended system prompt with read access to its references). Load it the way the harness would, with its references and the tools it needs; a run that sees only the `SKILL.md` body tests a different artifact.
- Give each run a realistic request in a fresh session. Never pass the expected answer, the failure being tested, or the author's context; the author's context hides gaps a real user would hit.
- Check the outcome (files produced, answer given, state changed). Read transcripts too: a run can follow the skill's steps superficially and still miss the point, and that's a fail.
- A check the baseline also passes every time measures the model, not the skill. Keep it only if it guards against a regression the skill could cause.
- Run on each model the skill will be used with, when that's more than one.
- A large gain on a few cases that's also visible in tokens or time is worth more than a small average gain; report both.
- At High tier, or when trimming, ablate the skill's sections: remove one, rerun, and cut sections whose removal changes nothing. If the no-skill arm ties the skill, recommend deleting it.

## Always-on instructions (`AGENTS.md`, global instructions, rules)

These load into every task, so they can raise cost and narrow behaviour across the board.

- Build cases from tasks the repo or user actually gets: recent issues, PRs, and requests. Score with outcomes that already exist where possible: tests, build, lint, or the reviewer's acceptance criteria.
- Compare three arms when evaluating a change: no file, current file, edited file. Report tokens and turns as prominently as pass rate.
- At High tier, ablate individual rules (remove one, rerun) to find rules that cost more than they help. Otherwise remove rules the suite shows have no effect.

## Prompts and LLM features in a product

- Cases come from production inputs or logs, sampled to include borderline and unusual ones.
- Pin the model and settings the product uses, and rerun the suite whenever either changes.
- Once live, sample production outputs and run the code checks and validated judges on them. Track each failure rate with its interval, and turn new failure patterns into cases.
