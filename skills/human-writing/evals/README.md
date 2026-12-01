# human-writing evals

- **Target:** `human-writing` SKILL.md and references.
- **Decision:** does the skill beat no skill for teammates who don't share the author's global instructions? Afterwards, a regression gate for edits.
- **Baseline:** the same model with no skill and no personal instructions (`--safe-mode`).
- **Quality owner:** Scott Kitchell.
- **Tier:** Standard. A wrong draft costs time and trust, and teammates use the skill regularly. The suite is still small: 12 cases, 1 trial. It needs 15+ cases and 3 trials before verdicts mean much.

## Failure modes

| Mode | Severity | Seen in | Check |
| --- | --- | --- | --- |
| prose-hides-list: parallel points or scan-worthy details buried in paragraphs | High | target 02, 08 | Human. A judge needs 20+ owner labels with 8+ fails first. |
| misses-end-reader: copy ignores who reads it | Medium | target 06 | Human |
| unclear-headings: not high-level enough | Medium | target 01 | Human |
| too-long: detail throughout | Medium | baseline 05 (04 near-miss) | Human |
| choppy-or-filler: short sharp sentences, vague or AI-ish prose | Medium | baseline 07 (target 04 near-miss) | Human |
| formal-framing: letter-style greeting and sign-off | Low | baseline 01 | Human |

No code checks yet: none of the owner's failures were mechanical (em dashes, preambles).

## Running

1. Cases 09-12 are real requests disguised into other domains. Cases 01-04 are undisguised real requests: they live in the git-ignored `private/` folder and only the owner has them. Disguise them before sharing.
2. Per case and arm: `evals/run-claude.sh <input_file> <target|baseline> <trial> <outdir>`. Use an outdir outside the repo. The `smoke` cases (02, 06, 08) cost about $0.60 for both arms. The full suite costs about $6. Case 03 writes an HTML file, which is the real output to label.
3. Build a blind sheet with `python3 evals/build-sheet.py runs/<name>.html <seed> <case>=<target.json>,<baseline.json> ...`. It renders both arms the same way, including HTML files a run wrote, and keeps the key in a separate file. The owner marks each output pass or fail with one sentence, then copies the labels into chat.
4. Unblind, add results to a report in `reports/`, and add new labels to `private/`.
