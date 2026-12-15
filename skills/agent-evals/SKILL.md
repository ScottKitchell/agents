---
name: agent-evals
description: Designs, runs, and maintains right-sized evals for agent skills, instructions, prompts, subagents, and agentic workflows. Use when asked to eval, test, or benchmark agent or LLM output, compare versions or models, build an LLM judge, or check whether a change helps.
argument-hint: '[skill, prompt, or agent change to evaluate]'
metadata:
  author: ScottKitchell
---

# Agent Evals

An eval earns its cost only if its result changes a decision: ship or hold, keep or revert, which failure to fix next. Build the smallest suite that can change that decision, trust it only as far as its evidence goes, and leave a report someone else can act on.

The user is rarely an eval expert. Make the technical calls yourself, and ask them only for what they uniquely hold: real examples, what good looks like, how bad a failure is, and their budget. When a call is worth understanding, name the practice in a line (for example "this is a **regression eval**: it should stay near 100%").

## 1. Frame the eval

Establish before building anything:

- **Target:** the artifact and version under test, and what it's for.
- **Decision and baseline:** what the result decides, and what it's compared against: no artifact, the previous version, or another model. With no change pending, default to "does it beat having no artifact?" and keep the suite as a regression gate. Write the decision rule before the first run (for example, "cut the section unless the target beats the baseline beyond noise") and apply it as written.
- **Quality owner:** the one person whose judgement defines "good", usually the user or an expert they name, not the developer.
- **Existing setup:** build on any eval runner, suite, or testing notes already in place (a test framework, promptfoo, Inspect, a harness's eval command) rather than starting a parallel one. Search for a public benchmark for the same task; use its tasks only when they match what the artifact does for its users, otherwise borrow its case designs, rubrics, and graders. Public scores say little about one team's use and may be inflated by training contamination.

Set the **rigour tier** to the higher of the two rows below. If context doesn't say how bad a wrong output is and who it reaches, ask, then recommend a tier with one line of reasoning.

| Signal | Light | Standard | High |
| --- | --- | --- | --- |
| Worst plausible failure | Annoying, obvious | Costs time or trust | Harms people, money, data, or compliance, or can't be undone |
| Reach | The author | A team, regular use | Customers or unattended runs |

| Tier | Cases | Trials per case | Scoring | Holdout |
| --- | --- | --- | --- | --- |
| Light | 5-10 | 1 (3 for flaky cases) | Code checks plus the owner reviewing every output | None |
| Standard | 15-30 | 3 | Code checks; judges only once validated against owner labels | About 20% of cases |
| High | 50+ | 3-5, report pass^k | As Standard, plus a second labeller to check agreement | Locked, refreshed from new real cases |

Hill-climbing (repeatedly changing the artifact to raise its score) needs at least Standard, because it needs a holdout. At any tier, check silent failure modes (plausible but wrong) first; nobody else will catch them. If the output is subjective, cheap to eyeball, and rarely used, say an eval isn't worth it and suggest the owner reviews a few outputs after each change.

If the user's aim is to improve the artifact and it hasn't been compared with how experienced practitioners do the job, suggest that research first (an expert-research skill if installed): it finds improvements more cheaply, and the eval then tests them.

## 2. Look at real outputs before writing checks

Checks written before anyone reads outputs test imagined failures.

1. Gather 10-20 real inputs: logs, past transcripts, recent tasks, tickets, or examples the user knows went well or badly. Ask the user where they live. Synthesise only to fill gaps (step 4).
2. Run the target, and the baseline if any, on them in a clean context with only what a real user would give it.
3. Have the quality owner judge each output pass or fail with a sentence on why. Shuffle and blind the arms, and don't show your opinion first. Give them an editable sheet, or let them reply in chat with one verdict line per output. Treat any known-good outputs (such as past expert work) as references for what good contains, not text to match.
4. Group failures into named **failure modes** and count them. Add your own observations from transcripts, marked as yours.
5. Ask the owner how severe each mode is. Keep the frequent or severe ones.

Stop when new outputs stop revealing new modes. The owner's labels and critiques become your first cases and later your judge's examples.

## 3. Choose a check for each failure mode

Use the cheapest check that reliably catches the mode:

1. **Code checks:** rules, schemas, regexes, file or state assertions, test suites, forbidden tool calls, cost or step limits. Assert what the mode is about, so valid alternative outputs still pass.
2. **LLM judge:** only for a recurring or severe mode code can't catch. One binary judge per mode; never a single "quality" score, 1-10 rating, or similarity metric, since they don't say what to fix. Read [references/judges.md](references/judges.md) before writing or trusting one.
3. **Human review:** for modes without a validated judge, and every output at Light tier.

Owner time is usually the scarcest budget; at Standard, aim for under an hour of labelling per full run. Validate judges first for the modes that take the most review time, and have the owner review flagged outputs plus a sample of the rest.

## 4. Build the case set

- Draw cases from the real inputs, including borderline ones, plus **negative cases** where the behaviour should not happen. Give every case a written reason: the mode or behaviour it guards.
- **Disguise** every real case before it enters the suite; in free text, a combination of details can identify a person or organisation even without names.
  - Keep what the case tests: the request's shape, the source material's structure and difficulty, and whatever triggers its failure mode. Change people, organisations, products, dates, numbers, and confidential facts.
  - Go further as the audience widens. For a team-only suite, replacing identifiers and sensitive facts is usually enough. For a shared or public suite, move the case to another domain with the same structure (a repo-permissions fix after a security audit becomes a kitchen-procedures fix after a hygiene inspection, with the same decisions, exceptions, and open questions). Check invented names don't belong to real people or companies.
  - Apply the **motivated intruder** test: could someone with public information and the suite work out who or what it's about? Ask the user to confirm; only they know what's identifying.
  - Keep the original timing relative to the request, and state the case's current date in the input.
  - Rerun the disguised case and confirm it still triggers its mode; owner labels on the original don't carry over. Keep originals out of the suite.
- Fill coverage gaps with synthetic inputs: pick the dimensions that matter (scenario, user type, difficulty), combine them, and turn each into a realistic input that actually exercises its intended mode.
- Split into **dev** cases (for iterating) and **holdout** cases (only to confirm a result) per the tier. Never copy holdout cases, or near paraphrases, into the artifact.

Lay out the suite per [references/suite.md](references/suite.md) (case format, results format, report template). Then read the one reference that matches the artifact:

- [references/skills-and-instructions.md](references/skills-and-instructions.md): skill triggering and output, `AGENTS.md` and other always-on instructions, subagents, and prompts.
- [references/workflows.md](references/workflows.md): multi-step agents, scheduled or background jobs, and anything with side effects.

## 5. Estimate cost, then run

Estimate first: cases × trials × arms × typical tokens and time per run, plus judge calls. Show it and agree a budget when it exceeds a few minutes or a trivial spend. To cut cost, drop cases that never fail and redundant checks first, then trials, and coverage of severe modes last.

- Run each trial in a fresh, isolated context with only the realistic input: nothing from earlier trials or this conversation, no expected answer, no hint of what's checked.
- Keep eval vocabulary ("eval", "test case", "judge", "expected") out of anything the run sees, including prompts, folders, and fixtures; models act differently when they notice a test.
- Give every arm the typical user's environment, without the author's personal instructions or other copies of the artifact unless they're under test.
- Capture every output, including files written, which may be the real deliverable. Record pass or fail per check with evidence, plus tokens, time, and cost per run. Prompt caching can skew cost between arms; compare tokens or warm-cache runs.
- At Standard and above, run the baseline twice as separate arms (an **A/A check**). Their gap is the noise floor: a gain no bigger isn't a win, and a gap beyond noise means the eval is unstable; find out why before trusting any result.

Never run against live systems, real accounts, or real people (messages, payments, writes) without the user's explicit approval for that run.

## 6. Report

Read failing transcripts, and a sample of passing ones, before writing the verdict. A near-0% pass rate usually means a broken case or check; fix the eval first.

Write the report from [references/suite.md](references/suite.md) so someone who wasn't here can decide and act:

- A one-line verdict against the baseline ("can't tell" when within noise) and the action: ship, hold, **trim** (cut parts that don't help), or **delete** (when the artifact doesn't beat having none).
- Pass rates with intervals, and the **paired** difference from the baseline, compared case by case. Small suites still detect only large differences: roughly 25 points at 20 cases, 15 at 50, and 10 at 100 for independent arms.
- Failure modes ranked by severity × count, with case IDs, evidence, and the likely fix, based on how practitioners handle that failure rather than a guess.
- Cost and time per run (per passing case when comparing models), and the change since the last report.
- Eval health: checks that never fail or always agree with the baseline, flaky cases, judge agreement, and anything not covered.

## 7. Maintain

- Turn every real incident or complaint into a case.
- When the suite passes near 100% for a while, treat it as a **regression** gate, and add harder real cases if the artifact still needs to improve. In CI, block merges only on code checks and cases that always passed before, never on judge verdicts or a small drop in pass rate, which are mostly noise at these sizes.
- When hill-climbing, fix each failure mode with a general principle covering its class of inputs, never a patch aimed at the dev cases.
- After repeated hill-climbing, refresh the holdout with new real cases; one that has influenced edits no longer measures generalisation.

Before finishing, check the suite is still the smallest that changes the decision, and every case, check, and judge traces to a failure mode the owner cares about.
