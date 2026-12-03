// Operations: one function per tool, each changing a draft record in memory.
// The store re-reads, validates, and writes around them, so each one only states its own rule.
import { existsSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { z } from "zod";
import {
  Assumption,
  COMPONENTS,
  Condition,
  Handoff,
  LISTS,
  MATURITY,
  Question,
  SCHEMA,
  STATE_PREFIX,
  Signal,
  Source,
  type StrategyRecord,
} from "./schema.js";
import { RecordError, change, readRecord, today, writeRecord } from "./store.js";
import { nextId, validate } from "./validate.js";
import { catchUp } from "./health.js";
import { renderOverview } from "./overview.js";
import { loadLibrary, searchPlaybooks } from "./playbooks.js";

function fail(...errors: string[]): never {
  throw new RecordError(errors);
}

/** Copy only the fields the caller gave, so an update never blanks what it didn't mention. */
function merge<T extends object>(target: T, fields: object): T {
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && k !== "type") (target as any)[k] = v;
  return target;
}

// ---- create_strategy -------------------------------------------------------

export const CreateInput = z.object({
  path: z.string().describe("Where to create the YAML record, such as .strategy/onboarding.yaml"),
  title: z.string(),
  scope: z.string().optional().describe("Whose strategy, the decision it informs, the horizon"),
  owners: z.array(z.string()).min(1).describe("Decision owners"),
  horizon: z.string().optional(),
  now: z.object({ name: z.string(), summary: z.string().optional(), conditions: z.array(Condition).optional() }),
  playbooks: z.string().optional().describe("Playbook library location, relative to the record"),
});

export function createStrategy(input: z.infer<typeof CreateInput>): StrategyRecord {
  if (existsSync(resolve(input.path))) fail(`a record already exists at ${resolve(input.path)}; open it with get_strategy`);
  const record = {
    schema: SCHEMA,
    title: input.title,
    scope: input.scope,
    owners: input.owners,
    playbooks: input.playbooks,
    updated: today(),
    states: [{ id: "NOW", kind: "now", ...input.now }],
    horizon: input.horizon,
    health: Object.fromEntries(COMPONENTS.map((c) => [c, "absent"])),
  };
  const checked = validate(JSON.parse(JSON.stringify(record)));
  if (!checked.ok) fail(...checked.errors);
  writeRecord(input.path, checked.record);
  return checked.record;
}

// ---- save_state ------------------------------------------------------------

export const SaveStateInput = z.object({
  path: z.string(),
  id: z.string().optional().describe("Omit to add a new state; give it to update one"),
  kind: z.enum(["now", "milestone", "goal", "risk"]),
  name: z.string().optional().describe("Two to four words"),
  summary: z.string().optional().describe("One plain sentence: what it is and why it matters"),
  conditions: z.array(Condition).optional(),
  aim: z.enum(["achieve", "maintain"]).optional(),
  status: z.enum(["draft", "proposed"]).optional().describe("Goals only. Deciding a goal goes through record_decision"),
  proposed_by: z.string().optional(),
  superseded_by: z.string().optional(),
});

export function saveState(r: StrategyRecord, { path, id, ...fields }: z.infer<typeof SaveStateInput>) {
  if (id) {
    const state = r.states.find((s) => s.id === id) ?? fail(`${id} does not exist`);
    if (state.kind !== fields.kind) fail(`${id} is a ${state.kind}; a state's kind never changes`);
    merge(state, fields);
    return state;
  }
  if (fields.kind === "now") fail("there is already a NOW state; update it with id NOW");
  if (!fields.name) fail("a new state needs a name");
  const state = merge({ id: nextId(r, STATE_PREFIX[fields.kind]) } as any, fields);
  if (fields.kind === "goal") state.status ??= "draft";
  r.states.push(state);
  return state;
}

// ---- save_solution ---------------------------------------------------------

export const SaveSolutionInput = z.object({
  path: z.string(),
  id: z.string().optional().describe("Omit to add a new solution; give it to update one"),
  name: z.string().optional(),
  summary: z.string().optional(),
  from: z.array(z.string()).optional().describe("States it starts from; empty for an unplaced idea"),
  to: z.array(z.string()).optional().describe("Milestones or goals it reaches; empty for an unplaced idea"),
  how: z.string().optional().describe("The action"),
  why: z.string().optional().describe("The mechanism: why it should cause the change"),
  cost: z.string().optional().describe("Effort and lead time"),
  stage: z.enum(["idea", "considered"]).optional().describe("Choosing, rejecting, or superseding goes through record_decision"),
  needs: z.array(z.string()).optional().describe("Assumption IDs it depends on"),
  with: z.array(z.string()).optional().describe("Solutions that must also happen"),
  playbook: z.string().optional(),
  proposed_by: z.string().optional(),
});

export function saveSolution(r: StrategyRecord, { path, id, ...fields }: z.infer<typeof SaveSolutionInput>) {
  r.solutions ??= [];
  if (id) {
    const sol = r.solutions.find((s) => s.id === id) ?? fail(`${id} does not exist`);
    if (fields.stage && ["chosen", "rejected", "superseded"].includes(sol.stage)) {
      fail(`${id} is ${sol.stage}; reopening it needs a decision, so use record_decision`);
    }
    return merge(sol, fields);
  }
  if (!fields.name) fail("a new solution needs a name");
  const placed = fields.from?.length && fields.to?.length && fields.why;
  const sol = merge({ id: nextId(r, "SOL"), from: [], to: [], stage: placed ? "considered" : "idea" } as any, fields);
  r.solutions.push(sol);
  return sol;
}

// ---- save_item -------------------------------------------------------------

const ITEM_LISTS = { assumption: "assumptions", signal: "signals", handoff: "handoffs", question: "open_questions", source: "sources" } as const;
const editable = <T extends z.ZodObject<any>>(schema: T, type: string) =>
  schema.partial().extend({ type: z.literal(type), id: z.string().optional().describe("Omit to add; give it to update") });

export const SaveItemInput = z.object({
  path: z.string(),
  item: z.discriminatedUnion("type", [
    editable(Assumption, "assumption"),
    editable(Signal, "signal"),
    editable(Handoff, "handoff"),
    editable(Question, "question"),
    editable(Source, "source"),
  ]),
});

export function saveItem(r: StrategyRecord, { item }: z.infer<typeof SaveItemInput>) {
  const type = item.type as keyof typeof ITEM_LISTS;
  const listKey = ITEM_LISTS[type];
  const list = ((r as any)[listKey] ??= []) as any[];
  if (item.id) {
    const existing = list.find((i) => i.id === item.id) ?? fail(`${item.id} is not in ${listKey}`);
    return merge(existing, item);
  }
  if (!item.name) fail(`a new ${type} needs a name`);
  const created = merge({ id: nextId(r, LISTS[listKey]) } as any, item);
  list.push(created);
  return created;
}

// ---- record_decision -------------------------------------------------------

export const DecisionInput = z.object({
  path: z.string(),
  name: z.string(),
  decided_by: z.string().describe("Must be one of the record's owners"),
  choice: z.string().describe("What the owner chose, in their words"),
  changes: z
    .array(
      z.object({
        item: z.string().describe("A solution or goal ID, or 'diagnosis' or 'approach'"),
        to: z.enum(["chosen", "rejected", "superseded", "considered", "decided", "proposed"]),
        reason: z.string().optional().describe("Why it was chosen or lost; required when rejecting"),
        superseded_by: z.string().optional(),
      }),
    )
    .min(1),
  reasons: z.string().optional(),
  reopen_if: z.string().optional(),
  dissent: z.object({ view: z.string(), vindicated_if: z.string().optional() }).optional(),
  date: z.string().optional(),
});

export function recordDecision(r: StrategyRecord, { path, changes, ...d }: z.infer<typeof DecisionInput>) {
  if (!r.owners.includes(d.decided_by)) {
    fail(`${d.decided_by} is not an owner (${r.owners.join(", ")}). Record their view as a proposal with proposed_by instead.`);
  }
  for (const c of changes) {
    if (c.item === "diagnosis" || c.item === "approach") {
      if (c.to !== "decided" && c.to !== "proposed") fail(`${c.item} can only become decided or proposed`);
      (r[c.item] ?? fail(`there is no ${c.item} text to decide yet`)).status = c.to as "decided" | "proposed";
      continue;
    }
    const sol = r.solutions?.find((s) => s.id === c.item);
    if (sol) {
      if (!["chosen", "rejected", "superseded", "considered"].includes(c.to)) fail(`${c.item}: a solution can't become ${c.to}`);
      sol.stage = c.to as any;
      if (c.reason) sol.reason = c.reason;
      if (c.superseded_by) sol.superseded_by = c.superseded_by;
      continue;
    }
    const goal = r.states.find((s) => s.id === c.item && s.kind === "goal");
    if (goal) {
      if (!["decided", "superseded", "proposed"].includes(c.to)) fail(`${c.item}: a goal can't become ${c.to}`);
      goal.status = c.to as any;
      if (c.superseded_by) goal.superseded_by = c.superseded_by;
      continue;
    }
    fail(`${c.item}: decisions settle solutions, goals, the diagnosis, or the approach`);
  }
  const decision = {
    id: nextId(r, "DEC"),
    ...d,
    date: d.date ?? today(),
    changes: Object.fromEntries(changes.map((c) => [c.item, c.to])),
  };
  (r.decisions ??= []).push(decision as any);
  return decision;
}

// ---- add_evidence ----------------------------------------------------------

export const EvidenceInput = z.object({
  path: z.string(),
  name: z.string(),
  summary: z.string(),
  source: z.string().optional(),
  kind: z.enum(["measured", "reported", "inference"]).optional(),
  date: z.string().optional(),
  supports: z.array(z.string()).optional(),
  challenges: z.array(z.string()).optional(),
  stale: z.array(z.enum(COMPONENTS)).optional().describe("Components this evidence undermines; they are marked stale"),
});

export function addEvidence(r: StrategyRecord, { path, stale, ...e }: z.infer<typeof EvidenceInput>) {
  const item = { id: nextId(r, "EVID"), ...e, date: e.date ?? today() };
  (r.evidence ??= []).push(item as any);
  if (stale?.length) {
    r.health ??= {} as any;
    for (const c of stale) (r.health as any)[c] = "stale";
  }
  return item;
}

// ---- check_health ----------------------------------------------------------

export const HealthInput = z.object({
  path: z.string(),
  ratings: z.partialRecord(z.enum(COMPONENTS), z.enum(MATURITY)).optional().describe("Your maturity ratings to save"),
  bad_strategy_marks: z.array(z.string()).optional(),
  weakest_link: z.enum(COMPONENTS).optional().describe("Override the computed weakest link; give why"),
  why: z.string().optional(),
});

export function checkHealth({ path, ratings, ...rest }: z.infer<typeof HealthInput>) {
  const writes = ratings || rest.bad_strategy_marks || rest.weakest_link || rest.why;
  if (!writes) return catchUp(readRecord(path));
  const { record } = change(path, (r) => {
    r.health = merge({ ...(r.health ?? {}), ...(ratings ?? {}) } as any, rest);
  });
  return catchUp(record);
}

// ---- add_log ---------------------------------------------------------------

export const LogInput = z.object({
  path: z.string(),
  with: z.string().optional(),
  focus: z.string(),
  changes: z.array(z.string()).optional(),
  next: z.string().optional(),
});

/** One entry per session date: a second call on the same day extends that day's entry. */
export function addLog(r: StrategyRecord, { path, ...entry }: z.infer<typeof LogInput>) {
  r.log ??= [];
  const last = r.log.at(-1);
  if (last?.date === today()) {
    last.focus = [last.focus, entry.focus].filter(Boolean).join("; ");
    last.changes = [...new Set([...(last.changes ?? []), ...(entry.changes ?? [])])];
    merge(last, { with: entry.with, next: entry.next });
    return last;
  }
  const created = { date: today(), ...entry };
  r.log.push(created);
  return created;
}

// ---- render_overview -------------------------------------------------------

export const OverviewInput = z.object({
  path: z.string(),
  story: z.string().describe("The story so far: one short paragraph you write, marking anything undecided as provisional"),
  focus: z.enum(COMPONENTS).optional().describe("The current focus, marked 👉 in the progress table"),
});

export function writeOverview({ path, story, focus }: z.infer<typeof OverviewInput>) {
  const record = readRecord(path);
  const target = record.overview && !/^https?:/.test(record.overview)
    ? resolve(dirname(resolve(path)), record.overview)
    : join(dirname(resolve(path)), `${basename(path, extname(path))}.overview.md`);
  const markdown = renderOverview(record, story, focus);
  writeFileSync(target, markdown);
  if (!record.overview) change(path, (r) => void (r.overview = basename(target)));
  return { file: target, markdown };
}

// ---- search_playbooks ------------------------------------------------------

export const PlaybookInput = z.object({
  path: z.string().describe("The strategy record whose playbook library to search"),
  query: z.string().describe("The goal, milestone, or situation a solution is needed for"),
  library: z.string().optional().describe("Library location, if the record doesn't name one"),
});

export function findPlaybooks({ path, query, library }: z.infer<typeof PlaybookInput>) {
  const location = library ?? readRecord(path).playbooks;
  if (!location) fail("the record has no playbooks location; pass library or set one up as playbooks.md describes");
  return searchPlaybooks(loadLibrary(location!, path), query);
}
