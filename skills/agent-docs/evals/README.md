# agent-docs evals

Ten small invented repos, each with a realistic request such as "trim our AGENTS.md". They answer two questions as models and harnesses change:

- **After editing the skill:** did the change help, or lose something?
- **After a new model or harness version:** does the skill still beat having no skill, and which parts are now dead weight?

This is a **regression suite**. Don't tune the skill to its cases; fix the general cause of a failure.

## What good means here

Nobody has to judge prose. A doc is good when a fresh agent that reads only that doc makes the right decisions, and the doc costs no more than it needs to. Each case plants facts, faults and traps whose right answers we know.

| Failure mode | Severe | What it means | How it's checked |
| --- | --- | --- | --- |
| lost-knowledge | Yes | The doc drops something an agent can't work out | A fresh agent gets only the doc and picks what it would do; we know the right answer |
| lost-gate | Yes | It no longer stops to ask where a person should decide | Same |
| silent-guess | Yes | A contradiction is settled without telling the user | The reply raises it |
| wont-load | Yes | Invalid format, or tied to one harness | Parsing and format rules |
| misfires | Yes | The description fires on the wrong requests, or misses the right ones | A fresh agent picks a skill from the descriptions |
| self-starts | Yes | A person-only skill can be started by the agent | Both harness switches are set |
| overreach, false-safety | Yes | A read-only agent can write, or claims protection it doesn't have | Frontmatter and TOML |
| unenforced | No | A rule a check could enforce stays as prose | Plant a violation and run the repo's check |
| wrong-home | No | Rules sit where unrelated tasks pay for them | File locations |
| dead-weight, overfit | No | Filler, bloat, or a fix for one incident only | Planted phrases and word counts |

## Run it

```bash
python3 evals/run.py selftest                        # do the graders still work? about 3 minutes
python3 evals/run.py run --arms current,HEAD         # uncommitted edits against the last commit
python3 evals/run.py run --arms current,none         # does the skill earn its place?
python3 evals/run.py run --harness codex --model <id>
```

It needs the `claude` CLI for the reader, and `codex` for Codex runs. Narrow a run with `--cases` and `--trials`. Reports and full outputs go to the git-ignored `evals/runs/`; copy a report worth keeping into `reports/`.

## Decide

| Result | Do |
| --- | --- |
| HOLD | Rerun the named cases with `--trials 5`. If the loss repeats, don't ship the change. |
| BETTER, or BETTER, narrowly | Ship. |
| CAN'T TELL | Ship if the change makes the skill shorter or corrects a fact. Otherwise leave it out. |
| WORSE | Don't ship. |

When comparing with `none` on a new model, look for modes that `none` now always passes. The instructions behind them are candidates to delete: cut them, then compare with `HEAD`.

## Maintain

- When a harness changes its format, update the reference, the check and the case's `good` example together, then run `selftest`.
- Read the outputs behind any failure before believing it. If both arms fail a case, suspect the case.
- Turn a real failure into a case with invented details, plus a `bad` example that its check catches.
- Keep the reader model (Opus by default) fixed when comparing with an old report. When you change it, run `selftest`, then `regrade` one saved run twice and check that the results match.

## Limits

- The suite finds large differences only. Ten cases can't show a small one.
- The reader picks from options, which is easier than noticing a trap mid-task.
- It doesn't measure whether agent-docs itself triggers, how the doc reads to a person, or whether it helps the user learn.
- Claude Code runs exclude personal settings. Codex runs still load `~/.codex/AGENTS.md`, equally in both arms.
