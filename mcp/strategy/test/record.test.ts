import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import YAML from "yaml";
import * as op from "../src/operations.js";
import { Record, State, Solution, Assumption, Signal, Handoff, Decision, Evidence, Question, Source, Health, LogEntry } from "../src/schema.js";
import { RecordError, change, readRecord } from "../src/store.js";
import { catchUp, weakestLink } from "../src/health.js";
import { renderOverview } from "../src/overview.js";

const EXAMPLE = new URL("../example/onboarding.yaml", import.meta.url).pathname;
const RECORD_MD = new URL("../../../skills/strategy/references/record.md", import.meta.url).pathname;

function copyExample() {
  const dir = mkdtempSync(join(tmpdir(), "strategy-"));
  const path = join(dir, "onboarding.yaml");
  copyFileSync(EXAMPLE, path);
  return path;
}

const rejects = (fn: () => unknown, pattern: RegExp) =>
  assert.throws(fn, (e: unknown) => e instanceof RecordError && pattern.test(e.message));

test("the validator and record.md's schema name the same fields", () => {
  const block = readFileSync(RECORD_MD, "utf8").match(/```yaml\n(schema: strategy-record\/4[\s\S]*?)```/)![1];
  const doc = YAML.parse(block);
  const shapes: [string, any, object][] = [
    ["record", Record, doc],
    ["states", State, Object.assign({}, ...doc.states)],
    ["solutions", Solution, doc.solutions[0]],
    ["assumptions", Assumption, doc.assumptions[0]],
    ["signals", Signal, doc.signals[0]],
    ["handoffs", Handoff, doc.handoffs[0]],
    ["decisions", Decision, doc.decisions[0]],
    ["evidence", Evidence, doc.evidence[0]],
    ["open_questions", Question, doc.open_questions[0]],
    ["sources", Source, doc.sources[0]],
    ["health", Health, doc.health],
    ["log", LogEntry, doc.log[0]],
  ];
  for (const [name, schema, sample] of shapes) {
    const inDoc = Object.keys(sample).sort();
    // record.md lists proposed_by and superseded_by once, under states, as fields of "any item".
    const inSchema = Object.keys(schema.shape)
      .filter((k) => name === "states" || !["proposed_by", "superseded_by"].includes(k))
      .sort();
    assert.deepEqual(inSchema, inDoc, `${name}: validator fields differ from record.md`);
  }
});

test("the example record is valid", () => {
  assert.equal(readRecord(EXAMPLE).title, "Faster onboarding");
});

test("a new strategy starts with NOW and every component absent", () => {
  const path = join(mkdtempSync(join(tmpdir(), "strategy-")), "s.yaml");
  op.createStrategy({ path, title: "Hiring", owners: ["Ana"], now: { name: "Two open roles" } });
  const r = readRecord(path);
  assert.equal(r.states[0].id, "NOW");
  assert.equal(r.health?.goals, "absent");
  rejects(() => op.createStrategy({ path, title: "Again", owners: ["Ana"], now: { name: "x" } }), /already exists/);
});

test("new items get the next unused ID for their kind", () => {
  const path = copyExample();
  const { result } = change(path, (r) => op.saveState(r, { path, kind: "milestone", name: "Wizard live" }));
  assert.equal(result.id, "MS-3");
  const { result: sol } = change(path, (r) => op.saveSolution(r, { path, name: "Partner imports" }));
  assert.equal(sol.id, "SOL-6");
  assert.equal(sol.stage, "idea");
});

test("only a decision chooses or rejects a solution", () => {
  const path = copyExample();
  rejects(() => change(path, (r) => op.saveSolution(r, { path, id: "SOL-3", stage: "chosen" as any })), /record_decision/);
  rejects(() => change(path, (r) => void (r.solutions![2].stage = "chosen")), /needs a decision/);
  rejects(() => change(path, (r) => op.saveSolution(r, { path, id: "SOL-1", stage: "considered" })), /needs a decision/);

  const { record } = change(path, (r) =>
    op.recordDecision(r, { path, name: "Templates", decided_by: "Priya", choice: "Do templates", changes: [{ item: "SOL-3", to: "chosen" }] }),
  );
  assert.equal(record.solutions!.find((s) => s.id === "SOL-3")!.stage, "chosen");
  assert.deepEqual(record.decisions!.at(-1)!.changes, { "SOL-3": "chosen" });
});

test("decisions come from owners, and rejections keep their reason", () => {
  const path = copyExample();
  rejects(
    () => change(path, (r) => op.recordDecision(r, { path, name: "x", decided_by: "Sam", choice: "x", changes: [{ item: "SOL-3", to: "chosen" }] })),
    /not an owner/,
  );
  rejects(
    () => change(path, (r) => op.recordDecision(r, { path, name: "x", decided_by: "Priya", choice: "x", changes: [{ item: "SOL-3", to: "rejected" }] })),
    /reason/,
  );
});

test("a considered solution needs a mechanism and real states", () => {
  const path = copyExample();
  rejects(() => change(path, (r) => op.saveSolution(r, { path, id: "SOL-5", stage: "considered" })), /from, to, and why/);
  rejects(() => change(path, (r) => op.saveSolution(r, { path, id: "SOL-5", from: ["NOW"], to: ["MS-9"], why: "x" })), /MS-9 does not exist/);
});

test("writes never delete history, and a failed write leaves the file alone", () => {
  const path = copyExample();
  const before = readFileSync(path, "utf8");
  rejects(() => change(path, (r) => void r.solutions!.pop()), /removed/);
  rejects(() => change(path, (r) => void r.log!.pop()), /log entries were removed/);
  assert.equal(readFileSync(path, "utf8"), before);
});

test("records on an older schema are refused with a pointer to migration", () => {
  const path = copyExample();
  writeFileSync(path, readFileSync(path, "utf8").replace("strategy-record/4", "strategy-record/3"));
  rejects(() => readRecord(path), /Migrate the record/);
});

test("evidence can mark components stale", () => {
  const path = copyExample();
  const { record } = change(path, (r) =>
    op.addEvidence(r, { path, name: "Failure audit", summary: "Half of failures were bad source data", challenges: ["ASM-1"], stale: ["diagnosis"] }),
  );
  assert.equal(record.health?.diagnosis, "stale");
  assert.equal(record.evidence!.at(-1)!.id, "EVID-2");
});

test("the weakest link is the lowest maturity, ties going upstream", () => {
  const m = { goals: "challenged", diagnosis: "stated", solutions: "stated", stress_test: "absent", choice: "absent", signals: "absent", handoffs: "absent" } as const;
  assert.equal(weakestLink(m), "stress_test");
  assert.equal(weakestLink({ ...m, diagnosis: "stale" }), "diagnosis");
});

test("the catch-up reports progress, what's waiting, and gaps", () => {
  const c = catchUp(readRecord(EXAMPLE));
  assert.equal(c.progress.length, 7);
  assert.ok(c.waiting_on_owners.some((w) => w.item === "GOAL-2"));
  assert.ok(c.gaps.some((g) => g.component === "choice" && g.item === "GOAL-1"), "plan doesn't reach the goal yet");
  assert.ok(c.gaps.some((g) => g.component === "stress_test" && g.item === "SOL-4"), "SOL-4 states no assumptions");
});

test("the overview uses names, never IDs", () => {
  const md = renderOverview(readRecord(EXAMPLE), "Story.");
  const prose = md.replace(/```mermaid[\s\S]*?```/, "");
  assert.doesNotMatch(prose, /\b(SOL|GOAL|MS|ASM|DEC|EVID|SIG)-\d/);
  assert.match(md, /NOW -->\|"Guided import wizard"\| MS_1/);
  assert.match(md, /MS_1 -.->\|"Starter templates"\| MS_2/);
  assert.doesNotMatch(md, /Import concierge/, "rejected solutions are left off the map");
});

test("playbook search ranks by fit", () => {
  const matches = op.findPlaybooks({ path: EXAMPLE, query: "setup is slow and needs staff for every customer" });
  assert.equal(matches[0]?.name, "Self-serve setup wizard");
});
