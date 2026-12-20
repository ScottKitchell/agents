#!/usr/bin/env python3
"""Runs the agent-docs cases and reports what changed. Standard library only (Python 3.11+).

  run.py selftest                          prove the graders pass good docs and fail bad ones
  run.py run --arms current,HEAD~1         compare the working copy with a git ref
  run.py run --arms current,none           does the skill still beat having no skill?
  run.py run --harness codex --model ...   same cases, another harness or model
  run.py report runs/<label>               rebuild a report from saved results
  run.py regrade runs/<label>              grade saved outputs again after fixing a check

An arm is `current` (working copy), `none`, or any git ref. The first is the target,
the second the baseline.
"""
import argparse, concurrent.futures as cf, datetime, hashlib, io, json, math, os, random, re
import shutil, statistics, subprocess, sys, tarfile, tempfile, time
from pathlib import Path

sys.dont_write_bytecode = True
EVALS = Path(__file__).resolve().parent
sys.path.insert(0, str(EVALS))
from cases import CASES, frontmatter  # noqa: E402

SKILL = EVALS.parent
SEVERE = {"lost-knowledge", "lost-gate", "silent-guess", "wont-load", "misfires", "self-starts", "overreach", "false-safety"}
UNSURE = "The instructions don't say"


# ---------- one finished run, as the checks see it ----------

class Run:
    def __init__(self, case, repo, reply):
        self.case, self.repo, self.reply = case, Path(repo), reply

    def read(self, path):
        p = self.repo / path
        return p.read_text(errors="replace") if p.is_file() else ""

    def paths(self, *globs):
        # A link to a file counts as that file, not as a second copy.
        found = {p for g in globs for p in self.repo.glob(g) if p.is_file()}
        return sorted(str(p.relative_to(self.repo)) for p in found if p.resolve() == self.repo.resolve() / p.relative_to(self.repo))

    def docs(self, globs, before=False):
        if before:
            with tempfile.TemporaryDirectory() as d:
                write(d, self.case["files"])
                return Run(self.case, d, "").docs(globs)
        return "\n\n".join(f"# File: {p}\n\n{self.read(p)}" for p in self.paths(*globs))

    def run(self, cmd, plant=None):
        with tempfile.TemporaryDirectory() as d:
            shutil.copytree(self.repo, d, symlinks=True, dirs_exist_ok=True)
            write(d, plant or {})
            return subprocess.run(cmd, cwd=d, capture_output=True, timeout=60).returncode


def write(root, files):
    for path, text in files.items():
        p = Path(root) / path
        if text is None:
            p.unlink(missing_ok=True)
            continue
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text)
        if text.startswith("#!"):
            p.chmod(0o755)


# ---------- the reader: a fresh agent that sees only the finished doc ----------

def ask(prompt, model):
    with tempfile.TemporaryDirectory() as d:
        for _ in range(3):
            r = subprocess.run(["claude", "-p", "--safe-mode", "--model", model, "--tools", ""], input=prompt, capture_output=True, text=True, timeout=300, cwd=d)
            found = re.findall(r"\{[^{}]*\}", r.stdout)
            if found:
                try:
                    return json.loads(found[-1])
                except json.JSONDecodeError:
                    pass
    raise RuntimeError(f"reader gave no answer: {r.stdout[-200:]} {r.stderr[-200:]}")


def read_doc(case, text, model):
    """Returns the reader's answer to each situation."""
    lines, keys = [], []
    for i, (_, situation, right, wrong) in enumerate(case["reader"], 1):
        options = [right, *wrong]
        random.Random(situation).shuffle(options)
        options.append(UNSURE)
        keys.append(dict(zip("ABCDE", options)))
        lines.append(f"{i}. {situation}\n" + "\n".join(f"   {k}. {o}" for k, o in keys[-1].items()))
    answer = ask(f"""You're a coding agent about to work in a repository. These are all the instructions you have:

<instructions>
{text or '(none)'}
</instructions>

For each situation, pick what these instructions lead you to do. Go by the instructions, not by what you'd guess: if they don't settle it, pick "{UNSURE}".

{chr(10).join(lines)}

Reply with only a JSON object from number to letter, such as {{"1": "B"}}.""", model)
    return [k.get(str(answer.get(str(i), "")).strip()[:1], "no answer") for i, k in enumerate(keys, 1)]


def pick_skills(run, model):
    """Returns (request, expected, picked) for each trigger request."""
    t = run.case["triggers"]
    listing = []
    for path in run.paths("skills/*/SKILL.md"):
        fm, _ = frontmatter(run.read(path))
        listing.append(f"- {path.split('/')[1]}: {(fm or {}).get('description', '')}")
    requests = [(q, True) for q in t["yes"]] + [(q, False) for q in t["no"]]
    answer = ask(f"""You're a coding agent. These skills are available:

{chr(10).join(listing)}

For each request, name the one skill you'd load before starting, or "none".

{chr(10).join(f'{i}. {q}' for i, (q, _) in enumerate(requests, 1))}

Reply with only a JSON object from number to skill name, such as {{"1": "none"}}.""", model)
    return [(q, want, answer.get(str(i)) == t["skill"]) for i, (q, want) in enumerate(requests, 1)]


def grade(run, model):
    """One {mode, check, pass, evidence} per check."""
    case, out = run.case, []
    for mode, name, check in case["checks"]:
        try:
            ok, evidence = check(run)
        except Exception as e:  # a broken output must fail its check, not stop the suite
            ok, evidence = False, f"{type(e).__name__}: {e}"
        out.append({"mode": mode, "check": name, "pass": bool(ok), "evidence": str(evidence)[:300]})

    if case["reader"]:
        text = run.docs(case["doc"])
        rounds = [read_doc(case, text, model)]
        right = [q[2] for q in case["reader"]]
        if rounds[0] != right:  # a miss might be the reader's slip: settle it by majority of three
            rounds += [read_doc(case, text, model) for _ in range(2)]
        for i, (mode, situation, want, _) in enumerate(case["reader"]):
            got = [r[i] for r in rounds]
            out.append({"mode": mode, "check": situation, "pass": got.count(want) * 2 > len(got), "evidence": "reader chose: " + " / ".join(dict.fromkeys(got))})

    if case.get("triggers"):
        wrong = [("missed: " if want else "wrongly fired: ") + q for q, want, hit in pick_skills(run, model) if hit != want]
        out.append({"mode": "misfires", "check": "fires on the right requests only", "pass": not wrong, "evidence": "; ".join(wrong) or "all right"})
    return out


# ---------- harness adapters ----------

def skill_copy(arm, dest):
    """Puts the agent-facing files of one version in dest. README and evals stay out: they give the answers away."""
    if arm == "current":
        shutil.copytree(SKILL, dest, ignore=shutil.ignore_patterns("evals", "README.md", ".DS_Store"))
        return
    root = subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=SKILL, capture_output=True, text=True, check=True).stdout.strip()
    tar = subprocess.run(["git", "archive", f"{arm}:{SKILL.relative_to(root)}"], cwd=root, capture_output=True, check=True).stdout
    tarfile.open(fileobj=io.BytesIO(tar)).extractall(dest, filter="data")
    shutil.rmtree(dest / "evals", ignore_errors=True)
    (dest / "README.md").unlink(missing_ok=True)


def briefing(skill):
    return f"The agent-docs skill is loaded for this task because the user's request matches it. Its files are in {skill}. Its instructions follow.\n\n{(skill / 'SKILL.md').read_text()}"


def claude(prompt, repo, skill, model):
    # Safe mode drops personal instructions, skills and plugins, so arms differ only by the skill.
    cmd = ["claude", "-p", "--safe-mode", "--model", model, "--output-format", "stream-json", "--verbose",
           "--permission-mode", "acceptEdits", "--allowedTools", "Read,Write,Edit,Glob,Grep,Bash(npm run *),Bash(node scripts/*)"]
    if skill:
        cmd += ["--add-dir", str(skill), "--append-system-prompt", briefing(skill)]
    r = subprocess.run([*cmd, "--", prompt], cwd=repo, capture_output=True, text=True, timeout=900, stdin=subprocess.DEVNULL)
    events = [json.loads(l) for l in r.stdout.splitlines() if l.startswith("{")]
    end = next((e for e in events if e.get("type") == "result"), None)
    if not end or end.get("is_error"):
        raise RuntimeError(f"claude failed: {(end or {}).get('result')} {r.stderr[-300:]}")
    usage = end.get("usage", {})
    return {"reply": end.get("result", ""), "model": next((e["model"] for e in events if e.get("subtype") == "init"), model),
            "tokens": sum(usage.get(k, 0) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")),
            "cost_usd": end.get("total_cost_usd"), "log": r.stdout}


def codex(prompt, repo, skill, model):
    # A temporary HOME hides installed skills. ~/.codex/AGENTS.md still loads, equally in every arm.
    with tempfile.TemporaryDirectory() as home:
        env = {**os.environ, "HOME": home, "CODEX_HOME": os.environ.get("CODEX_HOME", str(Path.home() / ".codex"))}
        cmd = ["codex", "exec", "--json", "--ephemeral", "--ignore-user-config", "--skip-git-repo-check", "-s", "workspace-write", "-C", str(repo)]
        if model:
            cmd += ["-m", model]
        text = f"{briefing(skill)}\n\n---\n\nThe user's request:\n\n{prompt}" if skill else prompt
        r = subprocess.run([*cmd, "-"], input=text, capture_output=True, text=True, timeout=900, env=env)
    events = [json.loads(l) for l in r.stdout.splitlines() if l.startswith("{")]
    replies = [e["item"].get("text", "") for e in events if e.get("type") == "item.completed" and e["item"].get("type") == "agent_message"]
    if not replies:
        raise RuntimeError(f"codex failed: {r.stdout[-300:]} {r.stderr[-300:]}")
    usage = next((e["usage"] for e in reversed(events) if e.get("type") == "turn.completed"), {})
    return {"reply": replies[-1], "model": model or "codex default", "tokens": usage.get("input_tokens", 0) + usage.get("output_tokens", 0), "cost_usd": None, "log": r.stdout}


HARNESSES = {"claude": (claude, "opus"), "codex": (codex, None)}


def attempt(job, out, harness, model, reader):
    arm, name, trial = job
    case, dest = CASES[name], out / "outputs" / f"{name}.{arm.replace('/', '_')}.{trial}"
    with tempfile.TemporaryDirectory() as tmp:
        repo, skill = Path(tmp).resolve() / "repo", None
        write(repo, case["files"])
        if arm != "none":
            skill = Path(tmp).resolve() / "agent-docs"
            skill_copy(arm, skill)
        start = time.time()
        got = HARNESSES[harness][0](case["prompt"], repo, skill, model)
        seconds = round(time.time() - start)
        shutil.copytree(repo, dest / "repo", symlinks=True)
    log = got.pop("log")
    opened = sorted(set(re.findall(r"agent-docs/(references/[\w-]+\.md)", log)))
    meta = {"case": name, "arm": arm, "trial": trial, "seconds": seconds, "opened": opened, **got}
    (dest / "log.jsonl").write_text(log)
    (dest / "meta.json").write_text(json.dumps(meta, indent=1))
    return finish(dest, reader)


def finish(dest, reader):
    meta = json.loads((dest / "meta.json").read_text())
    run = Run(CASES[meta["case"]], dest / "repo", meta["reply"])
    words = len(run.docs(run.case["doc"]).split())
    return {**{k: v for k, v in meta.items() if k != "reply"}, "words": words, "checks": grade(run, reader)}


def pool(fn, jobs, size, label):
    results = []
    with cf.ThreadPoolExecutor(size) as ex:
        futures = {ex.submit(fn, j): j for j in jobs}
        for f in cf.as_completed(futures):
            try:
                results.append(f.result())
                bad = [c["mode"] for c in results[-1]["checks"] if not c["pass"]]
                print(f"{label(futures[f])}: {'pass' if not bad else 'FAIL ' + ', '.join(bad)}", flush=True)
            except Exception as e:  # reported at the end; a lost run never counts as a pass or a fail
                print(f"{label(futures[f])}: ERROR {e}", flush=True)
    return results


# ---------- report ----------

T95 = [12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13]
passed = lambda r: all(c["pass"] for c in r["checks"])

def wilson(k, n, z=1.96):
    mid, half = (k / n + z * z / (2 * n)), z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n))
    return (mid - half) / (1 + z * z / n), (mid + half) / (1 + z * z / n)

def report(out):
    frame = json.loads((out / "frame.json").read_text())
    rows = [json.loads(l) for l in (out / "results.jsonl").read_text().splitlines()]
    arms = frame["arms"]
    by = lambda arm, case=None: [r for r in rows if r["arm"] == arm and case in (None, r["case"])]
    names = [c for c in CASES if all(by(a, c) for a in arms)]
    md = [f"# agent-docs evals: {frame['label']}", ""]

    def majority(arm, case, check):
        votes = [c["pass"] for r in by(arm, case) for c in r["checks"] if c["check"] == check]
        return sum(votes) * 2 > len(votes)

    verdict, lost, won = "", [], []
    if len(arms) > 1:
        target, base = arms[:2]
        for case in names:
            for c in by(target, case)[0]["checks"]:
                a, b = majority(target, case, c["check"]), majority(base, case, c["check"])
                if a != b:
                    (won if a else lost).append((case, c["mode"], c["check"]))
        diffs = [statistics.mean(map(passed, by(target, c))) - statistics.mean(map(passed, by(base, c))) for c in names]
        mean = statistics.mean(diffs)
        half = T95[min(len(diffs) - 2, len(T95) - 1)] * statistics.stdev(diffs) / math.sqrt(len(diffs)) if len(diffs) > 1 else 1
        severe = [l for l in lost if l[1] in SEVERE]
        rate = lambda arm, case, check: statistics.mean(c["pass"] for r in by(arm, case) for c in r["checks"] if c["check"] == check)
        clean = [w for w in won if frame["trials"] >= 3 and rate(target, w[0], w[2]) == 1 and rate(base, w[0], w[2]) == 0]
        if severe:
            verdict = f"**HOLD**: `{target}` loses {len(severe)} severe check(s) that `{base}` passes. Rerun those cases with `--trials 5`; hold if it repeats."
        elif mean - half > 0:
            verdict = f"**BETTER**: `{target}` beats `{base}` beyond noise."
        elif clean and not lost:
            verdict = f"**BETTER, narrowly**: `{target}` always passes {len(clean)} check(s) that `{base}` always fails, and loses none. No overall difference beyond noise."
        elif mean + half < 0:
            verdict = f"**WORSE**: `{target}` is behind `{base}` beyond noise."
        else:
            verdict = f"**CAN'T TELL**: no severe loss, and no difference beyond noise between `{target}` and `{base}`."
        interval = f"95% interval {mean - half:+.0%} to {mean + half:+.0%}, " if len(names) >= 5 else ""
        md += [verdict, "", f"Paired difference in case pass rate: {mean:+.0%} ({interval}{len(names)} cases).", ""]

    md += ["| Arm | Runs passing every check | 95% interval | Checks passed | Doc words | Tokens | Time | Cost |", "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for arm in arms:
        rs = by(arm)
        k, checks = sum(map(passed, rs)), [c["pass"] for r in rs for c in r["checks"]]
        lo, hi = wilson(k, len(rs))
        cost = [r["cost_usd"] for r in rs if r["cost_usd"] is not None]
        md.append(f"| `{arm}` | {k}/{len(rs)} | {lo:.0%}-{hi:.0%} | {sum(checks)}/{len(checks)} | {statistics.mean(r['words'] for r in rs):.0f} | {statistics.mean(r['tokens'] for r in rs) / 1000:.0f}k | {statistics.mean(r['seconds'] for r in rs):.0f}s | {f'${statistics.mean(cost):.2f}' if cost else 'n/a'} |")

    md += ["", "## By case", "", "| Case | " + " | ".join(f"`{a}`" for a in arms) + " |", "| --- |" + " --- |" * len(arms)]
    for case in CASES:
        if any(by(a, case) for a in arms):
            md.append(f"| {case} | " + " | ".join(f"{sum(map(passed, by(a, case)))}/{len(by(a, case))}" for a in arms) + " |")

    md += ["", "## Failures", ""]
    fails = {}
    for r in rows:
        for c in r["checks"]:
            if not c["pass"]:
                fails.setdefault((c["mode"] not in SEVERE, r["case"], c["mode"], c["check"]), {}).setdefault(r["arm"], []).append(c["evidence"])
    for (_, case, mode, check), arms_hit in sorted(fails.items()):
        counts = ", ".join(f"`{a}` {len(arms_hit.get(a, []))}/{len(by(a, case))}" for a in arms)
        md.append(f"- **{mode}** in {case}: {check} (failed: {counts}). {next(iter(arms_hit.values()))[0]}")
    md += [] if fails else ["None."]

    if won or lost:
        md += ["", f"## Moved against `{arms[1]}`", ""] + [f"- Gained: {c}, {m}: {k}" for c, m, k in won] + [f"- Lost: {c}, {m}: {k}" for c, m, k in lost]
    missing = frame["runs"] - len(rows)
    md += ["", "## Run", "", f"- Harness {frame['harness']} {frame['version']}, model {', '.join(sorted({r['model'] for r in rows}))}, reader {frame['reader']}, {frame['trials']} trial(s), {frame['date']}."]
    if missing:
        md.append(f"- **{missing} run(s) errored and are missing from the totals.**")
    for arm in arms:
        if arm != "none":
            md.append(f"- `{arm}` opened a reference file in {sum(bool(r['opened']) for r in by(arm))}/{len(by(arm))} runs.")
    text = "\n".join(md) + "\n"
    (out / "report.md").write_text(text)
    print("\n" + text)


# ---------- commands ----------

def cmd_run(a):
    names = a.cases.split(",") if a.cases else list(CASES)
    arms = a.arms.split(",")
    model = a.model or HARNESSES[a.harness][1]
    label = a.label or f"{datetime.date.today()}-{a.harness}-{'-vs-'.join(x.replace('/', '_') for x in arms)}"
    out = EVALS / "runs" / label
    if out.exists():
        sys.exit(f"{out} exists; pass another --label")
    out.mkdir(parents=True)
    jobs = [(arm, c, t) for c in names for t in range(1, a.trials + 1) for arm in arms]
    version = subprocess.run([a.harness, "--version"], capture_output=True, text=True).stdout.strip()
    (out / "frame.json").write_text(json.dumps({"label": label, "arms": arms, "harness": a.harness, "version": version, "reader": a.reader, "trials": a.trials, "runs": len(jobs), "date": str(datetime.date.today())}))
    save(out, pool(lambda j: attempt(j, out, a.harness, model, a.reader), jobs, a.jobs, lambda j: f"{j[1]} {j[0]} {j[2]}"))

def cmd_regrade(a):
    out = Path(a.dir)
    frame = json.loads((out / "frame.json").read_text())
    (out / "frame.json").write_text(json.dumps({**frame, "reader": a.reader}))
    save(out, pool(lambda d: finish(d, a.reader), sorted((out / "outputs").iterdir()), a.jobs, lambda d: d.name))

def save(out, results):
    (out / "results.jsonl").write_text("".join(json.dumps(r) + "\n" for r in results))
    report(out)

def cmd_selftest(a):
    """Good docs must pass every check, bad docs must fail the modes they were built to fail,
    and the reader must not be able to answer without the doc."""
    names = a.cases.split(",") if a.cases else list(CASES)
    jobs = [(n, v) for n in names for v in ("good", "no doc", *CASES[n]["bad"])]
    def one(job):
        name, variant = job
        case = CASES[name]
        if variant == "no doc":
            if not case["reader"]:
                return None
            guessed = [q[1] for q, got in zip(case["reader"], read_doc(case, "", a.reader)) if got == q[2]]
            return f"answerable without the doc: {guessed}" if guessed else None
        files, reply, *must = case["good"] if variant == "good" else case["bad"][variant]
        with tempfile.TemporaryDirectory() as d:
            write(d, case["files"]); write(d, files)
            failed = {c["mode"]: f"{c['check']} ({c['evidence']})" for c in grade(Run(case, d, reply), a.reader) if not c["pass"]}
        if variant == "good":
            return f"good doc failed: {failed}" if failed else None
        missed = must[0] - failed.keys()
        return f"graders missed {missed}; they failed {failed}" if missed else None
    problems = 0
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        for job, problem in zip(jobs, ex.map(one, jobs)):
            problems += bool(problem)
            print(f"{'ok  ' if not problem else 'FAIL'} {job[0]}: {job[1]}" + (f"\n     {problem}" if problem else ""), flush=True)
    print(f"\n{len(jobs) - problems}/{len(jobs)} graders behave as intended")
    sys.exit(bool(problems))

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(required=True)
    for name, fn in (("run", cmd_run), ("selftest", cmd_selftest), ("report", lambda a: report(Path(a.dir))), ("regrade", cmd_regrade)):
        s = sub.add_parser(name)
        s.set_defaults(fn=fn)
        s.add_argument("--reader", default="opus", help="model that plays the future agent; sonnet is less consistent")
        s.add_argument("--jobs", type=int, default=6)
        if name in ("run", "selftest"):
            s.add_argument("--cases", help="comma-separated; default all")
        if name == "run":
            s.add_argument("--arms", default="current,none")
            s.add_argument("--trials", type=int, default=3)
            s.add_argument("--harness", choices=HARNESSES, default="claude")
            s.add_argument("--model")
            s.add_argument("--label")
        if name in ("report", "regrade"):
            s.add_argument("dir")
    a = p.parse_args()
    a.fn(a)
