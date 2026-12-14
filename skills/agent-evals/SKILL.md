---
name: agent-evals
description: Designs, runs, and maintains right-sized evals for agent skills, instruction files, prompts, subagents, and agentic workflows. Use when asked to eval, test, benchmark, or measure agent or LLM output, compare versions or models, build a grader or LLM judge, or check whether an agent or prompt change helps.
argument-hint: '[skill, prompt, or agent change to evaluate]'
metadata:
  author: ScottKitchell
---

# Agent Evals

An eval earns its cost only if its result changes a decision: ship or hold, keep or revert, which failure to fix next. Build the smallest suite that can change that decision, trust it only as far as its evidence goes, and leave a report someone else can act on.

The user is rarely an eval expert. Make the technical calls yourself, and ask them only for what they uniquely hold: real examples, what good looks like, how bad a failure is, and their budget. When you make a call they'd benefit from understanding, name the practice in a line (for example "this is a **regression eval**: it should stay near 100%") so they learn the vocabulary as the suite grows.

## 1. Frame the eval

Before building anything, establish:

- **Target:** the artifact and version under test, and what it's for.
- **Decision:** what the result will decide, and what it's compared against (the **baseline**): no artifact, the previous version, or another model. When the user just wants evals with no change pending, default to "does it beat having no artifact?", then keep the suite as a regression gate for future edits. Write down the decision rule before the first run (for example, "cut the section unless the target beats the baseline beyond noise"), and apply it as written to the results.
- **Quality owner:** the one person whose judgement defines "good". Usually the user or a domain expert they name, not the developer.
- **Existing setup:** look for an eval runner, suite, or testing notes already in place (a test framework, promptfoo, Inspect, a harness's built-in eval command, skill-creator workspaces, a README's testing section) and build on it rather than starting a parallel one. Also search for a public benchmark or eval set for the same task. Use its tasks directly only when they match what the artifact does for its users, for example a coding benchmark's tasks for coding-agent instructions. Otherwise borrow its case designs, rubrics, and graders, and still build cases from real use: public scores say little about one team's use and may be inflated by training contamination.

Then set the **rigour tier**: the higher of the two rows below. Ask the user how bad a wrong output is and who it reaches if the context doesn't tell you, and recommend a tier with one line of reasoning.

| Signal | Light | Standard | High |
| --- | --- | --- | --- |
| Worst plausible failure | Annoying, obvious | Costs time or trust | Harms people, money, data, or compliance, or can't be undone |
| Reach | The author | A team, regular use | Customers or unattended runs |

Hill-climbing (repeatedly changing the artifact to raise its score) needs at least Standard, because it requires a holdout. Whatever the tier, check silent failure modes (plausible but wrong) first, since nobody will catch them otherwise.

| Tier | Cases | Trials per case | Scoring | Holdout |
| --- | --- | --- | --- | --- |
| Light | 5-10 | 1 (3 for flaky cases) | Code checks plus the quality owner reviewing every output | None |
| Standard | 15-30 | 3 | Code checks; judges only once validated against owner labels | About 20% of cases |
| High | 50+ | 3-5, report pass^k | As Standard, plus a second labeller to check agreement | Locked, refreshed from new real cases |

If the output is subjective, cheap to eyeball, and rarely used, say an eval isn't worth it and suggest the owner reviews a few outputs after each change instead.

Research finds improvements more cheaply than evals do, but it can't show they work. When the user's real aim is to improve the artifact and it hasn't yet been compared with how experienced practitioners do the same job, suggest that research first (an expert-research skill if one is installed), and give the eval its improvements to test.

## 2. Look at real outputs before writing checks

Checks written before anyone reads outputs test imagined failures.

1. Gather 10-20 real inputs to start: logs, past transcripts, recent tasks, support tickets, or examples the user knows went well or badly. Ask the user where these live. Synthesise only to fill gaps (see step 4).
2. Run the target, and the baseline if there is one, on them in a clean context, giving it only what a real user would.
3. Ask the quality owner to judge each output pass or fail, with a sentence on why. Shuffle arms and hide which produced each output, and don't show your opinion first. Put the sheet somewhere they can edit, or let them reply in chat with one verdict line per output. If they have known-good outputs (for example past work done by an expert), use those as references for what good contains, not as text to match.
4. Group the failures into named **failure modes** and count them. Add your own observations from reading transcripts, marked as yours.
5. For each mode, ask the owner how severe it is. Keep the modes that are frequent or severe; drop the rest.

Stop reading new outputs when they stop revealing new failure modes. Those owner labels and critiques become your first cases and later your judge's examples.

## 3. Choose a check for each failure mode

Prefer the cheapest check that reliably catches the mode:

1. **Code checks:** exact rules, schemas, regexes, file or state assertions, test suites, forbidden tool calls, cost or step limits. Free, fast, repeatable. Assert what the failure mode is about, so valid alternative outputs still pass.
2. **LLM judge:** only for a mode code can't catch that recurs or is severe. One binary judge per mode. Never a single "quality" score, 1-10 rating, or similarity metric; they don't say what to fix. Read [references/judges.md](references/judges.md) before writing or trusting one.
3. **Human review:** for modes no judge has been validated on yet, and for every output at Light tier.

The owner's time is usually the scarcest budget; at Standard, aim for under an hour of labelling per full run. Validate judges first for the modes that take the most review time, and have the owner review the outputs checks flag plus a sample of the rest rather than every output.

## 4. Build the case set

- Draw cases from the real inputs, including borderline ones. Add **negative cases**: inputs where the behaviour should not happen.
- **Disguise** every real case before it enters the suite. Removing names isn't enough: in free text, a combination of details can still identify a person or organisation.
  - Keep what the case tests: the shape of the request, the structure and difficulty of the source material, and whatever triggers its failure mode. Change everything else: people, organisations, products, dates, numbers, and confidential facts.
  - Go further as the audience widens. For a suite only the team sees, replacing identifiers and sensitive facts is usually enough. For a shared or public suite, move the case to a different domain with the same structure. For example, a message about fixing repo permissions after a security audit becomes a message about fixing kitchen procedures after a hygiene inspection, with the same number of decisions, exceptions, and open questions. Make sure invented names don't belong to real people or companies.
  - Apply the **motivated intruder** test: could someone with public information and the suite work out who or what the case is about? Ask the user to confirm, since only they know what's identifying.
  - Keep the original timing relative to the request, and state the case's current date in the input, so the agent doesn't spend effort on stale dates.
  - Rerun the disguised case and confirm it still triggers its failure mode. Owner labels on the original outputs don't carry over. Keep the originals out of the suite.
- Fill coverage gaps with synthetic inputs: pick the dimensions that matter (scenario, user type, input difficulty), write combinations, then turn each into a realistic input. Confirm each one actually exercises its intended failure mode.
- Every case has a written reason to exist: the failure mode or behaviour it guards.
- Split into **dev** cases (used while iterating) and **holdout** cases (run only to confirm a result) per the tier. Never copy holdout cases, or near paraphrases, into the artifact's instructions or examples.

Lay the suite out as described in [references/suite.md](references/suite.md), which holds the case format, results format, and report template.

For artifact-specific setup, read the one reference that matches:

- [references/skills-and-instructions.md](references/skills-and-instructions.md): skill triggering and output, `AGENTS.md` and other always-on instructions, subagents, and prompts.
- [references/workflows.md](references/workflows.md): multi-step agents, scheduled or background jobs, and anything with side effects.

## 5. Estimate cost, then run

Estimate before the first full run: cases × trials × arms (target plus baseline) × typical tokens and time per run, plus judge calls. Show the estimate when it exceeds a few minutes or a trivial spend, and agree a budget. To cut cost, first drop cases that never fail and checks that never disagree with each other, then reduce trials, and only then reduce coverage of severe modes.

Run each trial in a fresh, isolated context with nothing carried over from earlier trials or from this conversation. Give it the realistic input and nothing else: no expected answer, no hints about what's being checked. Keep anything the run can see from saying it's an eval: no "eval", "test case", "judge", or "expected" in prompts, folder names, or fixture names, since models act differently when they notice a test. Give every arm the same environment the artifact's typical user has, without the author's personal instructions or other copies of the artifact unless they're part of what's being tested. Capture every output the run produces, including files it writes, which may be the real deliverable rather than its reply. Record pass or fail per check with evidence, plus tokens, time, and cost per run. At Standard tier and above, run the baseline twice as two separate arms (an **A/A check**). The gap between them is the noise floor: a target gain no bigger than it isn't a win, and a gap beyond noise means the eval itself is unstable. Find out why before trusting any result. Prompt caching can skew cost between arms; compare tokens or warm-cache runs.

Never run against live systems, real accounts, or real people (messages, payments, writes) without the user's explicit approval for that run.

## 6. Report

Write the report from [references/suite.md](references/suite.md). It must let someone who wasn't here decide and act:

- A one-line verdict against the baseline, saying "can't tell" when the difference is within noise, and the action it implies: ship, hold, **trim** (cut the parts that don't help), or **delete** (when the artifact doesn't beat having none).
- Pass rates with intervals, and the **paired** difference from the baseline. Both arms ran on the same cases, so compare them case by case (see [references/suite.md](references/suite.md)); this detects smaller differences than comparing two separate pass rates. Small suites still detect only large differences: compared as independent arms, roughly 25 points at 20 cases, 15 at 50, and 10 at 100.
- Failure modes ranked by severity × count, each with example case IDs, evidence, and the most likely fix. Base each fix on how practitioners handle that failure rather than a guess, so each hill-climbing round tests a stronger candidate.
- Cost and time per run (per passing case when comparing models or prompts), and the change since the last report.
- Eval health: checks that never fail or always agree with the baseline, cases with mixed results across trials (flaky), judge agreement, and anything not covered.

Read failing transcripts, and a sample of passing ones, before writing the verdict. A near-0% pass rate usually means a broken case or check, not a broken artifact; fix the eval first.

## 7. Maintain

- Turn every real incident or user complaint into a case.
- When the suite passes near 100% for a while, treat it as a **regression** gate and add harder real cases if the artifact still needs to improve.
- If the repo has CI, offer to run the smoke subset there and block merges only on code checks and regression cases that always passed before. Don't block on a fixed small drop in pass rate or on judge verdicts; at these suite sizes both are mostly noise.
- When hill-climbing, fix each failure mode with a general principle that covers its class of inputs, never with a patch aimed at the particular dev cases; patches raise dev scores without generalising.
- After repeated hill-climbing, refresh the holdout with new real cases; a holdout that has influenced edits no longer measures generalisation.

Before finishing, check the suite is still the smallest one that changes the decision, and that every case, check, and judge traces to a failure mode the owner cares about.
