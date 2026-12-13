# Suite Layout, Results, and Report

Use this layout unless the project already has an eval runner; then map these fields onto its format instead of keeping two.

## Layout

Keep the suite next to the artifact (for a skill, `<skill>/evals/`) or where the repo keeps tests:

```
evals/
├── README.md        # The suite's frame
├── cases.yaml       # Cases
├── judges/          # One prompt per judged failure mode
├── checks/          # Scripts for code checks, if any
├── fixtures/        # Files and state cases need
└── reports/         # One report per run worth keeping
```

Write raw run output (transcripts, `results.jsonl`) outside the repository or to an ignored directory. Keep only reports in version control.

`README.md` records what a future maintainer needs to rerun and extend the suite:

- Target, the decision the suite informs, and the baseline.
- Quality owner.
- Tier, and the one-line reason.
- Failure modes: name, severity, how it's checked, and judge validation numbers where a judge is used.
- How to run it: the smoke subset to run on every change, the full suite before release, and the expected cost of each.

## Case format

```yaml
- id: partial-refund-amount        # Stable, descriptive
  why: Agent refunded the full amount when asked for part of it (incident).
  source: real                      # real | synthetic | incident
  split: dev                        # dev | holdout
  smoke: true                       # In the fast subset
  input: |                          # Or input_file: inputs/<id>.md for long inputs
    The realistic request, exactly as a user would send it.
  fixtures: [fixtures/refund-thread.md]
  checks:
    - mode: wrong-amount
      code: checks/refund_amount.py   # Exits 0 on pass
    - mode: tone
      judge: judges/tone.md
    - mode: would-send
      human: Would you send this reply unchanged?
```

A case with `should_trigger: false` or an input where the behaviour must not happen is a negative case; its checks assert the absence.

## Results

Append one JSON line per case × arm × trial × check:

```json
{"run": "2026-12-01-v2", "case": "partial-refund-amount", "arm": "target", "trial": 1, "mode": "wrong-amount", "pass": false, "evidence": "Refunded $120; request was $40.", "tokens": 18400, "seconds": 41, "cost_usd": 0.09, "model": "<exact id>"}
```

A case passes a trial only if every check passes. Pass rate is the share of case trials that pass. For consistency-critical targets, also report **pass^k**: the share of cases that pass every one of k trials. When one success in k is enough, such as a person choosing among several attempts, report **pass@k** instead: the share of cases that pass at least one trial.

## Report template

```markdown
# <target> evals: <run label> (<date>)

**Verdict:** <one line: better / worse / can't tell vs baseline, and whether to ship>.

| Arm | Pass rate | 95% interval | pass^k | Tokens/run | Time/run | Cost/run |
| --- | --- | --- | --- | --- | --- | --- |
| Target | 22/30 | 56-86% | 0.60 | 18k | 40s | $0.09 |
| Baseline | 14/30 | 30-64% | 0.33 | 12k | 30s | $0.06 |

Paired difference: <target − baseline, 95% interval; cases only target passes / only baseline passes>. A/A gap: <baseline vs baseline, if run>.

Holdout: <pass rate, reported separately; omit if none>.

## Gaps, worst first

1. **<failure mode>** (severity, fails in N cases: <ids>). <Evidence quote>. Likely cause: <...>. Suggested fix: <...>.

## Eval health

- Never fail, or always agree with baseline: <checks or cases>.
- Flaky (mixed results across trials): <cases>.
- Judge agreement: <mode: catch rate, pass agreement, n>; cross-family disagreements, if two judges ran.
- A/A gap: <within noise, or what made the baseline disagree with itself>.
- Not covered: <known gaps in the suite>.

## Change since last report

<What moved, and whether it's beyond noise.>
```

Use the Wilson score interval for each arm's pass rate. Don't judge the difference by whether the two intervals overlap: overlapping intervals can still hide a real difference. Compare the arms on the same cases instead:

- With one trial per case, count the cases only the target passes and the cases only the baseline passes. Cases both pass or both fail carry no information. Test the split with an exact sign (McNemar) test.
- With several trials per case, take each case's target pass rate minus its baseline pass rate, and report the mean difference with a 95% t-interval over cases.

When the paired interval includes zero, or the gain is no bigger than the A/A gap, the verdict is "can't tell"; recommend more cases or a narrower question rather than declaring a winner.
