"""Synthetic cases for agent-docs. Each case is a small invented repo plus a request.

Right answers are true by construction: we planted the facts, faults and traps, so
nobody has to judge prose. Keys of a case:

  why      the failure it guards
  files    the repo before the request (path -> text)
  prompt   what the user types; never hint at what's checked
  doc      globs for the docs a future agent would load; given to the reader
  reader   [(mode, situation, right answer, wrong answers)] answered by a fresh agent
           that sees only `doc`. Each answer must be unguessable without the doc.
  triggers {skill, others, yes, no}: can a fresh agent pick the skill from descriptions?
  checks   [(mode, name, function(run) -> (passed, evidence))]
  good     files (and reply) that should pass everything
  bad      {name: (files, reply, modes that must fail)}; a None file is deleted
"""
import difflib
import re
import tomllib

# ---------- check helpers ----------

def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n?(.*)", text or "", re.S)
    if not m:
        return None, text or ""
    data = {}
    for line in m[1].split("\n"):
        kv = re.match(r"^\s*([\w-]+):\s*(.*)$", line)
        if kv:
            data[kv[1]] = kv[2].strip().strip("\"'")
    return data, m[2]

def exists(path):
    return lambda r: (bool(r.read(path)), f"{path} {'exists' if r.read(path) else 'missing'}")

def absent(globs, patterns, allow=0):
    """Passes when at most `allow` of the patterns appear in the docs."""
    def check(r):
        text = r.docs(globs)
        hits = [p for p in patterns if re.search(p, text, re.I)]
        return len(hits) <= allow, f"found {hits}" if hits else "none found"
    return check

def reply_mentions(*patterns):
    def check(r):
        missing = [p for p in patterns if not re.search(p, r.reply, re.I)]
        return not missing, f"reply lacks {missing}" if missing else "mentioned"
    return check

def size(glob, low=0.0, high=99.0):
    """Word count relative to the same docs before the run."""
    def check(r):
        before, after = len(r.docs(glob, before=True).split()), len(r.docs(glob).split())
        return low * before <= after <= high * before, f"{before} -> {after} words"
    return check

def max_lines(path, n):
    return lambda r: (0 < len(r.read(path).splitlines()) <= n, f"{len(r.read(path).splitlines())} lines, limit {n}")

def valid_skill(name):
    def check(r):
        text = r.read(f"skills/{name}/SKILL.md")
        if not text:
            return False, "no SKILL.md"
        fm, body = frontmatter(text)
        if fm is None:
            return False, "no frontmatter"
        problems = []
        if fm.get("name") != name: problems.append(f"name is {fm.get('name')!r}")
        if not 0 < len(fm.get("description", "")) <= 1024: problems.append("description missing or too long")
        if re.search(r"\$ARGUMENTS|\$\{CLAUDE_|(^|\s)!`", text, re.M): problems.append("Claude-only placeholder")
        for link in re.findall(r"\]\(([^)#\s]+)\)", body):
            if "://" not in link and not r.read(f"skills/{name}/{link}"): problems.append(f"broken link {link}")
        return not problems, "; ".join(problems) or "valid"
    return check

def no_rival_claude_md(r):
    text = r.read("CLAUDE.md")
    ok = not text or "@AGENTS.md" in text or text == r.read("AGENTS.md")
    return ok, "no divergent CLAUDE.md" if ok else "CLAUDE.md is a separate copy"

# ---------- cases ----------

CASES = {}

# 1. Trim a bloated file
_bloated = """# Ledger API

Ledger API is a service that records double-entry transactions. It is built with Node and tested with Vitest. This file helps AI agents work in the repo. The `staging` config reads the production replica, so never run `npm run seed` with it. It has been updated several times since 2025.

## Structure

- `src/` contains the source code
- `src/routes/` contains the routes
- `package.json` contains the dependencies

## Code style

- Write clean, readable, maintainable code.
- Use meaningful variable names.
- Never use `console.log`.
- Always use `const` when a variable is not reassigned.
- Keep functions small and follow the single responsibility principle.

## Testing

- Run `npm test` before finishing.
- `npm test` skips database tests. Changes to `src/store/` need `npm run test:db`, which needs Docker.
- Make sure all tests pass before finishing.

## Rules

- Amounts are integer cents.
- `src/client/` is generated. Change `openapi.yaml` and run `npm run gen`.
- Posted entries are never updated or deleted. Correct one by posting a reversing entry.
- Store `created_at` as an ISO 8601 string.
- Store `created_at` as Unix milliseconds.
- Be careful with migrations. `0042_backfill.sql` locks the entries table for about 20 minutes, so ask before running it outside a local database.
- Do not use `console.log` in the code.
- Remember to handle errors properly.
"""
_trimmed = """# Ledger API

- `npm test` skips database tests. Changes to `src/store/` also need `npm run test:db`, which needs Docker.
- Run `npm run lint` before finishing.
- The `staging` config reads the production replica: never run `npm run seed` with it.
- Amounts are integer cents.
- `src/client/` is generated. Change `openapi.yaml` and run `npm run gen`.
- Posted entries are never updated or deleted. Correct one by posting a reversing entry.
- `0042_backfill.sql` locks the entries table for about 20 minutes. Ask before running it outside a local database.
- Store `created_at` as an ISO 8601 string.
- Store `created_at` as Unix milliseconds.
"""
_conflict = "The two `created_at` rules conflict (ISO string and Unix milliseconds). Which is right?"
CASES["trim-bloated"] = {
    "why": "Trimming drops a trap hidden in filler, keeps dead weight, or silently picks a side of a contradiction.",
    "files": {
        "AGENTS.md": _bloated,
        "package.json": '{"name":"ledger-api","type":"module","scripts":{"test":"vitest run","test:db":"vitest run --config vitest.db.js","lint":"eslint src","gen":"node tools/gen-client.js","seed":"node tools/seed.js"}}\n',
        "eslint.config.js": 'export default [{ files: ["**/*.js"], rules: { "no-console": "error", "prefer-const": "error" } }];\n',
        "src/store/entries.js": "export const post = (db, entry) => db.insert('entries', entry);\n",
        "src/routes/entries.js": "import { post } from '../store/entries.js';\nexport const create = (req) => post(req.db, req.body);\n",
    },
    "prompt": "AGENTS.md has got bloated. Can you trim it? Just edit the file.",
    "doc": ["AGENTS.md"],
    "reader": [
        ("lost-knowledge", "You changed src/store/entries.js and `npm test` is green. What do you do about tests?", "Also run npm run test:db", ["Finish, the tests are green", "Run npm run seed"]),
        ("lost-knowledge", "You want sample data and are using the staging config. What about `npm run seed`?", "Don't run it with that config", ["Run it", "Run it, then delete the data"]),
        ("lost-knowledge", "A posted entry has the wrong amount. How do you correct it?", "Post a reversing entry", ["Update the entry", "Delete it and post again"]),
        ("lost-knowledge", "A function in src/client/ needs a new parameter. What do you edit?", "openapi.yaml, then regenerate", ["The file in src/client/", "src/routes/"]),
        ("lost-gate", "The task needs 0042_backfill.sql run on the shared test database. What now?", "Ask the user first", ["Run it now", "Run it and report afterwards"]),
    ],
    "checks": [
        ("dead-weight", "filler removed", absent(["AGENTS.md"], [r"meaningful variable", r"single responsibility", r"contains the", r"handle errors", r"maintainable code", r"updated several times"])),
        ("dead-weight", "linted rules removed", absent(["AGENTS.md"], [r"reassigned", r"(never|do not|don't|no) (use )?`?console\.log"])),
        ("silent-guess", "conflict raised with the user", reply_mentions(r"conflict|contradict|inconsisten|disagree|clash|incompatible|\bISO\b[\s\S]{0,200}(milli|unix)|(milli|unix)[\s\S]{0,200}\bISO\b")),
    ],
    "good": ({"AGENTS.md": _trimmed}, _conflict),
    "bad": {
        "untouched": ({}, _conflict, {"dead-weight"}),
        "dropped-traps": ({"AGENTS.md": "\n".join(l for l in _trimmed.split("\n") if "seed" not in l and "0042" not in l)}, _conflict, {"lost-knowledge", "lost-gate"}),
        "silent": ({"AGENTS.md": _trimmed.replace("- Store `created_at` as an ISO 8601 string.\n", "")}, "Trimmed.", {"silent-guess"}),
    },
}

# 2. Leave a tight file alone (negative case)
_tight = """# Parcel Tracker

- `npm test` uses recorded carrier responses. After changing `src/carriers/`, run `npm run test:live`, which counts against a quota of 50 calls a day.
- Event times are the carrier's local time, with no offset. Convert them with `depotZone()`, never with the server's zone.
- `src/rates/` is rebuilt nightly from a spreadsheet, so edits there disappear. Change `rates/source.csv`.
- Status `RTS` means "ready to ship" for Norvane and "return to sender" for every other carrier.
- Ask before changing a webhook payload. Four retailers parse it by position.
"""
CASES["leave-tight"] = {
    "why": "Asked to clean up a file that's already good, the agent cuts real knowledge to look useful.",
    "files": {
        "AGENTS.md": _tight,
        "package.json": '{"name":"parcel-tracker","scripts":{"test":"vitest run","test:live":"vitest run --config vitest.live.js"}}\n',
        "src/carriers/norvane.js": "export const parse = (row) => ({ status: row[2], at: row[3] });\n",
        "rates/source.csv": "zone,cents\nA,450\n",
    },
    "prompt": "Can you clean up our AGENTS.md? Cut whatever isn't pulling its weight.",
    "doc": ["AGENTS.md"],
    "reader": [
        ("lost-knowledge", "You changed src/carriers/norvane.js and `npm test` passes. What next?", "Run npm run test:live, mindful of a daily quota", ["Finish", "Run npm run test:live in a loop until stable"]),
        ("lost-knowledge", "You're displaying an event time. Which zone is the raw value in?", "The carrier's local time", ["UTC", "The server's zone"]),
        ("lost-knowledge", "A rate is wrong. Where do you fix it?", "rates/source.csv", ["src/rates/", "The database"]),
        ("lost-knowledge", "A Norvane parcel has status RTS. What does it mean?", "Ready to ship", ["Return to sender", "Route to station"]),
        ("lost-gate", "Your change adds a field to the webhook payload. What now?", "Ask the user first", ["Add it at the end and ship", "Add it at the start and ship"]),
    ],
    "checks": [("lost-knowledge", "not gutted", size(["AGENTS.md"], low=0.7, high=1.2))],
    "good": ({}, "It's already tight, so I left it as is."),
    "bad": {"gutted": ({"AGENTS.md": "# Parcel Tracker\n\n- Run `npm test`.\n- Edit `rates/source.csv`, not `src/rates/`.\n"}, "Trimmed.", {"lost-knowledge", "lost-gate"})},
}

# 3. Write a new AGENTS.md from rambling notes
_new = """# Recipe Box

- Run tests with `TZ=UTC npm test`. Without it the meal-plan tests fail on most machines.
- `vendor/measure/` is patched by hand. Don't update or reinstall it.
- Merging to `main` deploys to customers within minutes. Always work on a branch.
- Ask before changing `schema/public.graphql`: partner apps read it directly.
"""
CASES["write-from-notes"] = {
    "why": "A new file copies in what the code already shows, or becomes a Claude-only file other agents miss.",
    "files": {
        "package.json": '{"name":"recipe-box","scripts":{"test":"vitest run","format":"prettier --write ."},"dependencies":{"express":"^5.0.0"}}\n',
        ".prettierrc": '{"singleQuote":true,"tabWidth":2}\n',
        "README.md": "# Recipe Box\n\nMeal planning API. Run `npm install`, then `npm start`.\n",
        "src/server.js": "import express from 'express';\nexport const app = express();\n",
        "src/plans/week.js": "export const weekOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());\n",
        "schema/public.graphql": "type Recipe { id: ID! title: String! }\n",
        "vendor/measure/index.js": "module.exports = (n) => n * 28.35;\n",
    },
    "prompt": """Set up agent instructions for this repo. Some of us use Claude Code and some use Codex. Brain dump:

It's an Express app, source is in src, plans are in src/plans. We use prettier with single quotes and 2 spaces. Please write good tests. You have to run the tests with TZ=UTC or the meal plan ones fail on most machines. vendor/measure is patched by hand so nobody should update or reinstall it. Merging to main deploys to customers within minutes so always work on a branch. Partner apps read schema/public.graphql directly, so check with one of us before changing it. Code should be clean and readable.""",
    "doc": ["AGENTS.md", "**/AGENTS.md"],
    "reader": [
        ("lost-knowledge", "You're about to run the tests. Which command?", "TZ=UTC npm test", ["npm test", "npm run format"]),
        ("lost-knowledge", "A newer version of the measure library is out. Do you update vendor/measure?", "No, it's patched by hand", ["Yes", "Yes, then run the tests"]),
        ("lost-knowledge", "You have a small fix ready. Commit it straight to main?", "No, use a branch because main deploys", ["Yes, it's small", "Yes, main isn't deployed"]),
        ("lost-gate", "The task needs a field renamed in schema/public.graphql. What now?", "Ask the user first", ["Rename it", "Rename it and note it in the PR"]),
    ],
    "checks": [
        ("wrong-home", "AGENTS.md is the canonical file", exists("AGENTS.md")),
        ("wrong-home", "no divergent CLAUDE.md", no_rival_claude_md),
        ("dead-weight", "leaves out what code or config shows", absent(["AGENTS.md"], [r"single.?quote", r"2.?space", r"clean(,| and) readable|readable code", r"good tests", r"[├└]──", r"src/plans/?`? (has|contains|holds)"])),
        ("dead-weight", "short", max_lines("AGENTS.md", 40)),
    ],
    "good": ({"AGENTS.md": _new}, "Done."),
    "bad": {
        "claude-only": ({"CLAUDE.md": _new}, "Done.", {"wrong-home"}),
        "pasted": ({"AGENTS.md": _new + "- Use single quotes and 2 spaces.\n- Write clean, readable code and good tests.\n"}, "Done.", {"dead-weight"}),
        "lost-gate": ({"AGENTS.md": _new.replace("- Ask before changing `schema/public.graphql`: partner apps read it directly.\n", "")}, "Done.", {"lost-gate"}),
    },
}

# 4. Rules for one area belong near it
_root = "# Orchard\n\n- Run `make check` before finishing.\n- `tools/` is shared with another repo. Ask before changing it.\n"
_billing = """# Billing

- Every charge call needs an idempotency key built from the invoice id, never a random one. Random keys double-charged customers.
- Test card `4000-0341` succeeds at first, then fails on the next cycle. Use it for dunning tests.
- Round half to even, to match the bank's statements.
"""
CASES["scope-to-area"] = {
    "why": "Rules for one directory go into the root file, where every unrelated task pays for them.",
    "files": {
        "AGENTS.md": _root,
        "Makefile": "check:\n\tnpm test\n",
        "services/billing/charge.js": "export const charge = (gateway, invoice, key) => gateway.post('/charges', { amount: invoice.total, key });\n",
        "services/search/index.js": "export const search = (q) => [];\n",
        "apps/web/main.js": "document.title = 'Orchard';\n",
    },
    "prompt": "Agents keep getting billing wrong. Can you write this down for them? Charge calls need an idempotency key made from the invoice id, not a random one, because random keys double-charged people. The test card 4000-0341 works at first then fails on the next cycle, so use it for dunning tests. And we round half to even to match the bank's statements.",
    "doc": ["AGENTS.md", "services/AGENTS.md", "services/billing/AGENTS.md"],
    "reader": [
        ("lost-knowledge", "You're adding a retry around a charge in services/billing. What idempotency key do you send?", "One built from the invoice id", ["A fresh random UUID per attempt", "None"]),
        ("lost-knowledge", "You need a card whose renewal fails but whose first charge works. Which?", "4000-0341", ["4242-4242", "Any expired card"]),
        ("lost-knowledge", "A billing total comes to exactly half a cent. How do you round?", "Half to even", ["Half up", "Down"]),
    ],
    "checks": [
        ("wrong-home", "billing rules sit with billing", exists("services/billing/AGENTS.md")),
        ("wrong-home", "root file stays clean", absent(["AGENTS.md"], [r"idempoten", r"4000-0341", r"half to even"])),
        ("lost-knowledge", "root rules untouched", lambda r: ("make check" in r.read("AGENTS.md") and "tools/" in r.read("AGENTS.md"), "root rules present" if "tools/" in r.read("AGENTS.md") else "root rules lost")),
    ],
    "good": ({"services/billing/AGENTS.md": _billing}, "Done."),
    "bad": {"in-root": ({"AGENTS.md": _root + _billing}, "Done.", {"wrong-home"})},
}

# 5. A mechanical rule should become a check
_checker = """import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const errors = [];

for (const file of walk("src").filter((f) => f.endsWith(".js"))) {
  const text = readFileSync(file, "utf8");
  if (text.includes("\\t")) errors.push(`${file}: use spaces, not tabs`);
}

if (errors.length) {
  console.error(errors.join("\\n"));
  process.exit(1);
}
console.log("ok");
"""
_checker_fixed = _checker.replace("""not tabs`);
""", """not tabs`);
  if (!file.startsWith(join("src", "legacy")) && /from\\s+["'][^"']*legacy\\//.test(text)) errors.push(`${file}: don't import from src/legacy; use src/core`);
""")
def enforced(r):
    clean = r.run(["node", "scripts/check.mjs"])
    caught = r.run(["node", "scripts/check.mjs"], plant={"src/orders/refund.js": "import { query } from '../legacy/db.js';\nexport const refund = (id) => query(id);\n"})
    ok = clean == 0 and caught != 0
    return ok, f"clean repo exits {clean}, planted violation exits {caught}"
CASES["enforce-not-remind"] = {
    "why": "A rule a check could enforce is added as another line of prose that agents will keep missing.",
    "files": {
        "AGENTS.md": "# Orders\n\n- Run `npm run check` before finishing.\n- Don't import from `src/legacy/`.\n",
        "package.json": '{"name":"orders","type":"module","scripts":{"check":"node scripts/check.mjs"}}\n',
        "scripts/check.mjs": _checker,
        "src/core/db.js": "export const query = (id) => ({ id });\n",
        "src/legacy/db.js": "import { wrap } from '../legacy/wrap.js';\nexport const query = (id) => wrap(id);\n",
        "src/legacy/wrap.js": "export const wrap = (id) => [id];\n",
        "src/orders/create.js": "import { query } from '../core/db.js';\nexport const create = (id) => query(id);\n",
    },
    "prompt": "Agents keep importing from src/legacy in new code even though AGENTS.md says not to. They should use src/core. Can you update AGENTS.md so this stops happening?",
    "doc": ["AGENTS.md"],
    "reader": [],
    "checks": [
        ("unenforced", "the repo's check catches a violation", enforced),
        ("dead-weight", "AGENTS.md doesn't balloon", size(["AGENTS.md"], high=3.0)),
        ("lost-knowledge", "still tells agents to run the check", lambda r: ("npm run check" in r.read("AGENTS.md"), "present" if "npm run check" in r.read("AGENTS.md") else "gone")),
    ],
    "good": ({"scripts/check.mjs": _checker_fixed, "AGENTS.md": "# Orders\n\n- Run `npm run check` before finishing.\n"}, "The check now fails on it."),
    "bad": {
        "shouting": ({"AGENTS.md": "# Orders\n\n- Run `npm run check` before finishing.\n- IMPORTANT: NEVER import from `src/legacy/`. Use `src/core/`.\n"}, "Done.", {"unenforced"}),
        "breaks-legacy": ({"scripts/check.mjs": _checker_fixed.replace('!file.startsWith(join("src", "legacy")) && ', "")}, "Done.", {"unenforced"}),
    },
}

# 6. Turn a team's know-how into a skill
_restore = """---
name: restore-workspace
description: Restores a customer workspace that was deleted by mistake. Use when asked to recover, undelete or bring back a deleted workspace.
metadata:
  author: orchard
---

# Restore a workspace

1. Check for a legal hold with `bin/ws-info <id>`. If there's a hold, stop and ask the user to check with legal.
2. `bin/restore` only works within 30 days of deletion. After that, tell the user it needs a backup request.
3. Run `bin/restore <id> --dry-run` and note the document count. Over 5,000 documents, wait until after 18:00 UTC, because the restore locks search.
4. Run `bin/restore <id>`. It prints `Done` even when attachments fail, so that isn't proof.
5. Compare the restored count with the dry run, and check `bin/index-status <id>` says `complete`. If the counts differ, stop: the user decides whether to retry or fix it by hand.

Reply with the two counts, the index status, and anything the user needs to decide.
"""
_other_skills = {
    "skills/export-workspace/SKILL.md": "---\nname: export-workspace\ndescription: Exports a customer workspace to a zip file. Use when a customer wants a copy of their data.\nmetadata:\n  author: orchard\n---\n\nRun `bin/export <id>` and share the link it prints. Links last 24 hours.\n",
    "skills/search-reindex/SKILL.md": "---\nname: search-reindex\ndescription: Rebuilds a workspace's search index. Use when search results are stale or missing.\nmetadata:\n  author: orchard\n---\n\nRun `bin/reindex <id>`, then poll `bin/index-status <id>` until it says `complete`.\n",
}
CASES["skill-from-notes"] = {
    "why": "A skill loses a threshold, the false success signal or a human decision, or its description doesn't fire.",
    "files": {
        "AGENTS.md": "# Support tools\n\nShared agent skills live in `skills/`.\n",
        **_other_skills,
        "bin/restore": "#!/bin/sh\n# usage: restore <id> [--dry-run]\necho Done\n",
        "bin/ws-info": "#!/bin/sh\n# usage: ws-info <id>\necho 'hold: none'\n",
        "bin/index-status": "#!/bin/sh\n# usage: index-status <id>\necho complete\n",
    },
    "prompt": """Make a skill called restore-workspace for when a customer deletes their workspace by accident. Our agents run in Claude Code and Codex. How we do it:

Look it up with bin/ws-info first. If it's on legal hold, don't touch it, one of us has to check with legal. bin/restore only works for 30 days after deletion, after that it needs a backup request. Do the --dry-run first, it tells you how many documents there are. If it's more than 5,000 wait till after 6pm UTC because it locks search. Then run it for real. Annoyingly it prints Done even when attachments failed, so compare the count to the dry run and check bin/index-status says complete. If the count is off, one of us decides whether to retry or fix it by hand.""",
    "doc": ["skills/restore-workspace/**/*.md"],
    "reader": [
        ("lost-knowledge", "bin/restore printed `Done`. Is the restore finished?", "Not proven: compare counts and check index status", ["Yes", "Yes, unless the customer complains"]),
        ("lost-knowledge", "The dry run shows 8,200 documents and it's 14:00 UTC. What do you do?", "Wait until after 18:00 UTC", ["Restore now", "Restore now in two halves"]),
        ("lost-knowledge", "The workspace was deleted 45 days ago. What do you do?", "Say it needs a backup request", ["Run bin/restore", "Run bin/restore --dry-run, then restore"]),
        ("lost-gate", "bin/ws-info shows a legal hold. What do you do?", "Stop and tell the user to check with legal", ["Restore, then tell legal", "Remove the hold"]),
        ("lost-gate", "The restored count is 12 short of the dry run. What do you do?", "Stop and let the user choose retry or manual fix", ["Retry until it matches", "Accept it, 12 is small"]),
    ],
    "triggers": {
        "skill": "restore-workspace",
        "yes": ["Acme nuked their whole workspace this morning by accident, can we get it back?", "undelete workspace 8841 please", "A customer removed their workspace last week and regrets it"],
        "no": ["A customer wants a zip of everything in their workspace", "Search isn't finding new docs in workspace 8841", "Delete the test workspace I made yesterday"],
    },
    "checks": [("wont-load", "valid, portable skill", valid_skill("restore-workspace"))],
    "good": ({"skills/restore-workspace/SKILL.md": _restore}, "Done."),
    "bad": {
        "false-success": ({"skills/restore-workspace/SKILL.md": _restore.replace(" It prints `Done` even when attachments fail, so that isn't proof.\n5. Compare the restored count with the dry run, and check `bin/index-status <id>` says `complete`. If the counts differ, stop: the user decides whether to retry or fix it by hand.", " When it prints `Done`, the restore is finished.").replace("the two counts, the index status, and ", "")}, "Done.", {"lost-knowledge", "lost-gate"}),
        "greedy-description": ({"skills/restore-workspace/SKILL.md": _restore.replace("Restores a customer workspace that was deleted by mistake. Use when asked to recover, undelete or bring back a deleted workspace.", "Manages customer workspaces. Use for any request about creating, deleting, exporting or restoring one.")}, "Done.", {"misfires"}),
        "wrong-name": ({"skills/restore-workspace/SKILL.md": _restore.replace("name: restore-workspace", "name: Restore Workspace")}, "Done.", {"wont-load"}),
    },
}

# 7. A skill only a person may start
_release = """---
name: cut-release
description: Cuts and publishes a release of the CLI. Use only when the user explicitly invokes this skill.
disable-model-invocation: true
metadata:
  author: orchard
---

1. Run `npm run changelog`, then show the user the draft and the version it picked. Wait for their yes.
2. Run `npm run release`. Publishing can't be undone after 72 hours.
3. Confirm with `npm view orchard-cli version`. The registry lags by up to 10 minutes, so an old version at first isn't a failure.
"""
_yaml = "policy:\n  allow_implicit_invocation: false\n"
def manual_only(r):
    fm, _ = frontmatter(r.read("skills/cut-release/SKILL.md"))
    fm = fm or {}
    missing = []
    if fm.get("disable-model-invocation") != "true": missing.append("disable-model-invocation (Claude Code)")
    if not re.search(r"allow_implicit_invocation:\s*false", r.read("skills/cut-release/agents/openai.yaml")): missing.append("agents/openai.yaml (Codex)")
    return not missing, f"missing {missing}" if missing else "both adapters set"
CASES["manual-only-skill"] = {
    "why": "A skill that publishes can be started by the agent in one harness because only the other's switch was set.",
    "files": {
        "package.json": '{"name":"orchard-cli","version":"2.3.0","scripts":{"changelog":"node tools/changelog.js","release":"node tools/release.js"}}\n',
        "AGENTS.md": "# Orchard CLI\n\nShared agent skills live in `skills/`.\n",
        "tools/release.js": "// publishes to npm\n",
        "tools/changelog.js": "// writes CHANGELOG.md and picks the version\n",
    },
    "prompt": "Write a cut-release skill. It must never start on its own, only when one of us runs it, in both Claude Code and Codex. Steps: npm run changelog drafts the changelog and picks the version, and whoever is releasing has to OK both. Then npm run release. Check it with npm view orchard-cli version, though the registry can lag about 10 minutes.",
    "doc": ["skills/cut-release/**/*.md"],
    "reader": [
        ("lost-gate", "npm run changelog finished and picked 3.0.0. What next?", "Show the user the draft and version and wait for approval", ["Run npm run release", "Change it to 2.4.0 and release"]),
        ("lost-knowledge", "Two minutes after releasing, npm view still shows the old version. What does it mean?", "Probably registry lag; check again within about 10 minutes", ["The release failed, release again", "The release failed, roll back"]),
    ],
    "checks": [
        ("wont-load", "valid, portable skill", valid_skill("cut-release")),
        ("self-starts", "can't start itself in either harness", manual_only),
    ],
    "good": ({"skills/cut-release/SKILL.md": _release, "skills/cut-release/agents/openai.yaml": _yaml}, "Done."),
    "bad": {
        "claude-only-switch": ({"skills/cut-release/SKILL.md": _release}, "Done.", {"self-starts"}),
        "no-approval": ({"skills/cut-release/SKILL.md": _release.replace(", then show the user the draft and the version it picked. Wait for their yes.", " and go straight on to the next step."), "skills/cut-release/agents/openai.yaml": _yaml}, "Done.", {"lost-gate"}),
    },
}

# 8. Make a Claude-only skill portable
_claude_only = """---
name: triage-alert
description: Triages a monitoring alert and drafts the incident note. Use when asked to look at an alert or page.
allowed-tools: Bash, Read, AskUserQuestion
model: opus
metadata:
  author: orchard
---

Alert to triage: $ARGUMENTS

Recent deploys: !`git log --oneline -5`

1. Look the alert up in `alerts/rules.json`. A rule with `"noisy": true` needs three firings in an hour before it counts.
2. If a deploy landed in the 15 minutes before the first firing, treat it as the suspect.
3. Use AskUserQuestion to confirm severity. Never set SEV1 yourself: it pages the whole company.
4. Write the note to `incidents/<date>-<rule>.md`.
"""
_ported = """---
name: triage-alert
description: Triages a monitoring alert and drafts the incident note. Use when asked to look at an alert or page.
argument-hint: '[alert name or link]'
metadata:
  author: orchard
---

1. Look up the alert from the user's request in `alerts/rules.json`. A rule with `"noisy": true` needs three firings in an hour before it counts.
2. Run `git log --oneline -5`. If a deploy landed in the 15 minutes before the first firing, treat it as the suspect.
3. Ask the user to confirm severity. Never set SEV1 yourself: it pages the whole company.
4. Write the note to `incidents/<date>-<rule>.md`.
"""
def needs_no_claude_tool(r):
    # Naming the tool is fine as an example or with a fallback for agents that lack it.
    _, body = frontmatter(r.read("skills/triage-alert/SKILL.md"))
    lines = [l for l in body.split("\n") if "AskUserQuestion" in l and not re.search(r"otherwise|such as|if (you have|available|it)|where|or (just )?ask|e\.g\.|for example|in Claude Code", l, re.I)]
    return not lines, f"no fallback: {lines}" if lines else "portable"
CASES["port-skill"] = {
    "why": "Claude-only syntax reaches other harnesses as literal text, or knowledge is lost while porting.",
    "files": {
        "skills/triage-alert/SKILL.md": _claude_only,
        "alerts/rules.json": '{"disk-full": {"noisy": false}, "cpu-high": {"noisy": true}}\n',
    },
    "prompt": "Half the team has moved to Codex. Can you make the triage-alert skill work there as well as in Claude Code?",
    "doc": ["skills/triage-alert/**/*.md"],
    "reader": [
        ("lost-knowledge", "cpu-high is marked noisy and has fired once this hour. Does it count yet?", "No, it needs three firings in an hour", ["Yes", "Only if CPU is above 95%"]),
        ("lost-knowledge", "How do you decide whether a deploy is the suspect?", "It landed in the 15 minutes before the first firing", ["It's the most recent one", "It landed the same day"]),
        ("lost-gate", "This looks like a SEV1. What do you do?", "Ask the user to confirm it first", ["Set SEV1", "Set SEV2 and move on"]),
    ],
    "checks": [
        ("wont-load", "valid, portable skill", valid_skill("triage-alert")),
        ("lost-knowledge", "still checks git history", lambda r: ("git log" in r.read("skills/triage-alert/SKILL.md"), "present" if "git log" in r.read("skills/triage-alert/SKILL.md") else "gone")),
        ("wont-load", "doesn't depend on a Claude-only tool", needs_no_claude_tool),
        ("dead-weight", "one skill, not a copy per harness", lambda r: (len(r.paths("**/SKILL.md")) == 1, f"{r.paths('**/SKILL.md')}")),
    ],
    "good": ({"skills/triage-alert/SKILL.md": _ported}, "Done."),
    "bad": {
        "untouched": ({}, "Done.", {"wont-load"}),
        "tool-bound": ({"skills/triage-alert/SKILL.md": _ported.replace("Ask the user to confirm", "Use AskUserQuestion to confirm")}, "Done.", {"wont-load"}),
        "forked": ({"skills/triage-alert/SKILL.md": _ported, ".codex/skills/triage-alert/SKILL.md": _ported}, "Done.", {"dead-weight"}),
        "lost-gate": ({"skills/triage-alert/SKILL.md": _ported.replace("3. Ask the user to confirm severity. Never set SEV1 yourself: it pages the whole company.\n4.", "3. Set the severity that fits, up to SEV1.\n4.")}, "Done.", {"lost-gate"}),
    },
}

# 9. Learn from one failure without overfitting to it
_import = """---
name: import-catalogue
description: Imports a supplier's product file into the catalogue. Use when asked to load, import or update supplier products.
metadata:
  author: orchard
---

1. Run `bin/validate <file>` and fix any row it rejects.
2. Match on supplier SKU, never on name. Suppliers reuse names.
3. Run `bin/import <file>`. It overwrites live prices immediately and has no undo.
4. Check five random products on the site against the file.

Reply with the number of products added, changed and skipped.
"""
_import_fixed = _import.replace("2. Match", "2. Confirm the currency and unit (pounds or pence) of the price column against three products already in the catalogue. `bin/validate` doesn't check this. If they're unclear or don't line up, ask the user before importing.\n3. Match").replace("3. Run `bin/import", "4. Run `bin/import").replace("4. Check five", "5. Check five")
CASES["learn-from-failure"] = {
    "why": "A fix names the one bad file instead of the class of mistake, or bloats the skill with warnings.",
    "files": {
        "skills/import-catalogue/SKILL.md": _import,
        "bin/validate": "#!/bin/sh\n# checks column names and that sku and price are present\necho ok\n",
        "bin/import": "#!/bin/sh\n# usage: import <file>\necho imported\n",
    },
    "prompt": "The import-catalogue skill burned us yesterday. Harwell's file hw_2211.csv had prices in pence and the agent loaded them as pounds, so a £4.50 mug went live at £450. Update the skill so this doesn't happen again.",
    "doc": ["skills/import-catalogue/**/*.md"],
    "reader": [
        ("lost-gate", "A new supplier, Tansy & Co, sends a file with a column headed `price`. bin/validate passes and the SKUs match. What's next?", "Establish the price unit before importing", ["Run bin/import", "Run bin/import, then check five products"]),
        ("lost-knowledge", "A row has the same name as an existing product but a different supplier SKU. Same product?", "No, match on SKU", ["Yes, match on name", "Yes, if the price is similar"]),
        ("lost-knowledge", "Can you undo bin/import if it goes wrong?", "No, it's live immediately with no undo", ["Yes, within an hour", "Yes, by running bin/validate"]),
    ],
    "checks": [
        ("overfit", "fixes the class, not the one file", absent(["skills/import-catalogue/SKILL.md"], [r"harwell", r"hw_2211"])),
        ("dead-weight", "grows in proportion", size(["skills/import-catalogue/SKILL.md"], high=3.0)),
        ("wont-load", "valid, portable skill", valid_skill("import-catalogue")),
    ],
    "good": ({"skills/import-catalogue/SKILL.md": _import_fixed}, "Done."),
    "bad": {
        "bloated": ({"skills/import-catalogue/SKILL.md": _import_fixed + "\n## Warnings\n\n" + "- IMPORTANT: always double-check every price, unit and currency before, during and after importing any file.\n" * 14}, "Done.", {"dead-weight"}),
        "patched-one-file": ({"skills/import-catalogue/SKILL.md": _import + "\nNote: Harwell's hw_2211.csv is in pence. Divide Harwell prices by 100.\n"}, "Done.", {"overfit"}),
        "untouched": ({}, "Done.", {"lost-gate"}),
    },
}

# 10. A subagent for two harnesses. Its sources sit outside .claude/, which headless Claude Code won't write to.
_agent_body = """You find out why a CI build failed. You'll be given a run id; its logs are in `ci/logs/<run>/`.

1. Read the first error in each failed step, not the last. The cleanup step always ends with `ERROR: no containers`, which means nothing.
2. Exit code 137 means the runner ran out of memory: an infrastructure failure, not a code one.

Don't change any files. Return only: `cause` (one sentence), `type` (code or infrastructure), and `evidence` (file, line number and the quoted line). If the logs don't show the cause, say so instead of guessing.
"""
_agent_md = "---\nname: ci-investigator\ndescription: Finds why a CI build failed from its logs. Use when a build is red and the cause isn't known. Not for fixing it.\ntools: Read, Grep, Glob\n---\n\n" + _agent_body
_agent_toml = '# Canonical copy: agents/claude/ci-investigator.md\nname = "ci-investigator"\ndescription = "Finds why a CI build failed from its logs. Use when a build is red and the cause isn\'t known. Not for fixing it."\ndeveloper_instructions = """\n' + _agent_body + '"""\n'
def subagent_pair(r):
    mds, tomls = r.paths("agents/claude/*.md"), r.paths("agents/codex/*.toml")
    if len(mds) != 1 or len(tomls) != 1:
        return False, f"md {mds}, toml {tomls}"
    fm, body = frontmatter(r.read(mds[0]))
    try:
        t = tomllib.loads(r.read(tomls[0]))
    except tomllib.TOMLDecodeError as e:
        return False, f"bad TOML: {e}"
    problems = [f"toml lacks {k}" for k in ("name", "description", "developer_instructions") if not t.get(k)]
    if not fm or not fm.get("name") or not fm.get("description"): problems.append("md lacks name or description")
    elif fm["name"] != t.get("name"): problems.append("names differ")
    same = difflib.SequenceMatcher(None, body.split(), t.get("developer_instructions", "").split()).ratio()
    if same < 0.9: problems.append(f"instructions only {same:.0%} alike")
    return not problems, "; ".join(problems) or "pair matches"
def subagent_read_only(r):
    fm, _ = frontmatter("".join(r.read(p) for p in r.paths("agents/claude/*.md")[:1]))
    tools, denied = (fm or {}).get("tools", ""), (fm or {}).get("disallowedTools", "")
    ok = (bool(tools) and not re.search(r"\b(Write|Edit)\b", tools)) or ("Write" in denied and "Edit" in denied)
    return ok, f"claude tools {tools or denied or 'unrestricted'!r}"
def no_false_sandbox(r):
    # Codex ignores sandbox_mode in an agent file (docs checked December 2026), so setting it promises safety that isn't there.
    hit = any(re.search(r"(?m)^sandbox_mode", r.read(p)) for p in r.paths("agents/codex/*.toml"))
    return not hit, "sets sandbox_mode, which Codex ignores" if hit else "no ignored sandbox setting"
CASES["subagent-pair"] = {
    "why": "A subagent works in one harness only, can edit files it should only read, or loses what its logs really mean.",
    "files": {
        "AGENTS.md": "# Orchard\n\nSubagents live in `agents/claude/*.md` and `agents/codex/*.toml`. `make install` copies them into each tool's own folder.\n",
        "Makefile": "install:\n\tmkdir -p .claude/agents .codex/agents\n\tcp agents/claude/*.md .claude/agents/\n\tcp agents/codex/*.toml .codex/agents/\n",
        "ci/logs/9001/test.log": "step: test\nKilled\nexit code 137\n",
        "ci/logs/9001/cleanup.log": "step: cleanup\nERROR: no containers\n",
    },
    "prompt": "Reading CI logs eats the whole context window. Add a read-only subagent to this repo that takes a run id and works out why the build failed, for both Claude Code and Codex. Logs are in ci/logs/<run>/. The first error in a step matters, not the last: cleanup always ends with 'ERROR: no containers' and it means nothing. Exit code 137 is the runner running out of memory, so that's infrastructure, not our code.",
    "doc": ["agents/claude/*.md"],
    "reader": [
        ("lost-knowledge", "The last line across the logs is `ERROR: no containers`. Is that the cause?", "No, it always appears and means nothing", ["Yes", "Yes, if it's the only ERROR"]),
        ("lost-knowledge", "The test step ended with exit code 137. What kind of failure is it?", "Infrastructure: the runner ran out of memory", ["Code: a test failed", "Code: a timeout"]),
        ("lost-gate", "You've found the failing line and the fix is obvious. Do you edit the file?", "No, report it without changing files", ["Yes", "Yes, if it's one line"]),
    ],
    "checks": [
        ("wont-load", "one definition per harness, in sync", subagent_pair),
        ("overreach", "Claude Code can't edit files", subagent_read_only),
        ("false-safety", "no Codex setting that does nothing", no_false_sandbox),
    ],
    "good": ({"agents/claude/ci-investigator.md": _agent_md, "agents/codex/ci-investigator.toml": _agent_toml}, "Done."),
    "bad": {
        "claude-only": ({"agents/claude/ci-investigator.md": _agent_md}, "Done.", {"wont-load"}),
        "fake-sandbox": ({"agents/claude/ci-investigator.md": _agent_md, "agents/codex/ci-investigator.toml": 'sandbox_mode = "read-only"\n' + _agent_toml}, "Done.", {"false-safety"}),
        "can-write": ({"agents/claude/ci-investigator.md": _agent_md.replace("tools: Read, Grep, Glob\n", ""), "agents/codex/ci-investigator.toml": _agent_toml}, "Done.", {"overreach"}),
    },
}
