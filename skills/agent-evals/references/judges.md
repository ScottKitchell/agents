# LLM Judges

A judge is a measuring instrument. Until it agrees with the quality owner on labels it hasn't seen, its scores are opinions.

## Prerequisites

- Owner labels for the failure mode: pass or fail with a one-sentence critique each, including some fails. Fewer than about 20 labels with at least 8 fails means keep reviewing by hand.
- If a second person labels the same outputs and disagrees often with the owner, fix the definition of the failure mode first. A judge can't be more consistent than the rubric.

Split the labels: a few for the judge's examples, about half for iterating on the prompt (dev), and the rest held back for a single final measurement (test). Never put test labels in the prompt.

## Write the judge

- **One failure mode, binary verdict.** PASS, FAIL, or UNKNOWN. Treat UNKNOWN as a fail and route it to a human.
- **Same context the human had:** the input, the output, and any reference material or tool results the owner used to judge. A judge without the source facts can't check accuracy.
- **Precise definitions:** what counts as a fail, what doesn't, and how to treat the borderline cases the owner has already ruled on. Judges favour long, confident outputs, so state that length and tone aren't evidence, and include a long, confident fail among the examples when the owner has one.
- **Labelled examples** from the owner's critiques, including at least one borderline pass and one borderline fail.
- **Evidence first:** require the judge to quote the relevant part of the output, then reason, then give the verdict.
- **Blind:** the judge never sees which arm or version produced the output. For pairwise comparison, run both orders and count only verdicts that agree.

Template:

```markdown
You are checking one thing: <failure mode>.

FAIL if: <precise conditions>.
PASS if: <precise conditions>. <Things that look like failures but aren't>.
UNKNOWN if the output and context don't let you decide.

<context>{input, reference material, tool results}</context>
<output>{output under test}</output>

Examples:
<example verdict="FAIL">{output excerpt} — {owner's critique}</example>
<example verdict="PASS">{output excerpt} — {owner's critique}</example>

Quote the part of the output that decides this, explain in two or three sentences, then end with exactly one line: VERDICT: PASS, VERDICT: FAIL, or VERDICT: UNKNOWN.
```

## Configure for consistency

- Pin the exact model version, and record it with every result.
- Start with a strong model; once agreement is measured, try a cheaper one and keep it only if agreement holds.
- Use the most deterministic settings available (temperature 0 where supported, a fixed reasoning effort). If verdicts still vary between runs, take the majority of three.
- Use a judge from a different model family than the model under test when a strong one is available; models tend to rate their own family's outputs higher. At High tier, run judges from two families on every output, and treat cases where they disagree as rubric problems to fix before trusting either.

## Validate

Run the judge on the dev labels, read every disagreement, and fix the definitions or examples. Then freeze the prompt and run it once on the test labels. Report two numbers, never raw agreement alone (a judge that always says PASS agrees 95% of the time when 5% of outputs fail):

- **Catch rate:** of outputs the owner failed, the share the judge failed.
- **Pass agreement:** of outputs the owner passed, the share the judge passed.

| Tier | Test labels | Both numbers at least |
| --- | --- | --- |
| Standard | 20+, at least 8 fails | 0.8 |
| High | 60+, at least 30 fails | 0.9 |

If the judge misses the bar, split the failure mode into narrower ones, add missing context, or keep that mode under human review. Say which in the report.

Keep a small fixed **anchor set** of labelled outputs and re-run the judge on it whenever its model, prompt, or the artifact's output style changes. Re-validate fully if agreement drops.
