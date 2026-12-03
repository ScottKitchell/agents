// The executable form of strategy-record/4, as written in skills/strategy/references/record.md.
// Objects are loose because the schema says "add fields when the strategy needs them".
import { z } from "zod";

export const SCHEMA = "strategy-record/4";

export const MATURITY = ["absent", "stated", "challenged", "evidenced", "stale"] as const;
export const COMPONENTS = ["goals", "diagnosis", "solutions", "stress_test", "choice", "signals", "handoffs"] as const;
export const STAGES = ["idea", "considered", "chosen", "rejected", "superseded"] as const;
export const DECIDED_STAGES = ["chosen", "rejected", "superseded"] as const;
export const BASIS = ["told", "sourced", "assumed", "unknown"] as const;
export const STATE_KINDS = ["now", "milestone", "goal", "risk"] as const;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");
const ids = z.array(z.string()).default([]);
const optIds = z.array(z.string()).optional();
const text = z.string().optional();

const named = {
  id: z.string(),
  name: z.string().min(1),
  summary: z.string().optional(),
  proposed_by: text,
  superseded_by: text,
};

export const Condition = z.looseObject({
  text: z.string(),
  basis: z.enum(BASIS).optional(),
  evidence: optIds,
});

export const State = z.looseObject({
  ...named,
  kind: z.enum(STATE_KINDS),
  conditions: z.array(Condition).optional(),
  aim: z.enum(["achieve", "maintain"]).optional(),
  status: z.enum(["draft", "proposed", "decided", "superseded"]).optional(),
});

export const Solution = z.looseObject({
  ...named,
  from: ids,
  to: ids,
  how: text,
  why: text,
  cost: text,
  stage: z.enum(STAGES),
  needs: optIds,
  with: optIds,
  playbook: text,
  reason: text,
});

export const Assumption = z.looseObject({
  ...named,
  basis: z.enum(BASIS).optional(),
  critical: z.boolean().optional(),
  if_false: text,
  test: text,
  status: z.enum(["open", "holding", "failed"]).optional(),
});

export const Signal = z.looseObject({
  ...named,
  watches: ids,
  threshold: text,
  response: text,
  watcher: text,
  review_by: date.optional(),
});

export const Handoff = z.looseObject({
  ...named,
  covers: ids,
  owner: text,
  contents: text,
  child: text,
});

export const Decision = z.looseObject({
  id: z.string(),
  name: z.string().min(1),
  date,
  decided_by: z.string().min(1),
  choice: z.string().min(1),
  changes: z.record(z.string(), z.string()).default({}),
  reasons: text,
  reopen_if: text,
  dissent: z.looseObject({ view: z.string(), vindicated_if: text }).optional(),
});

export const Evidence = z.looseObject({
  ...named,
  date,
  source: text,
  kind: z.enum(["measured", "reported", "inference"]).optional(),
  supports: optIds,
  challenges: optIds,
});

export const Question = z.looseObject({
  ...named,
  for: text,
  risk: text,
  next_step: text,
});

export const Source = z.looseObject({
  id: z.string(),
  name: z.string().min(1),
  ref: text,
  role: z.enum(["input", "data", "people-doc"]).optional(),
  query: text,
  last_read: date.optional(),
});

const Settled = z.looseObject({
  text: z.string(),
  status: z.enum(["draft", "proposed", "decided"]).optional(),
});

const maturity = z.enum(MATURITY).default("absent");
export const Health = z.looseObject({
  goals: maturity,
  diagnosis: maturity,
  solutions: maturity,
  stress_test: maturity,
  choice: maturity,
  signals: maturity,
  handoffs: maturity,
  bad_strategy_marks: z.array(z.string()).optional(),
  weakest_link: z.enum(COMPONENTS).optional(),
  why: text,
});

export const LogEntry = z.looseObject({
  date,
  with: text,
  focus: text,
  changes: optIds,
  next: text,
});

export const Record = z.looseObject({
  schema: z.literal(SCHEMA),
  title: z.string().min(1),
  scope: text,
  owners: z.array(z.string()).min(1),
  parent: z.looseObject({ ref: z.string(), serves: text, last_read: date.optional() }).optional(),
  children: z.array(z.string()).optional(),
  overview: text,
  playbooks: text,
  updated: date.optional(),
  sources: z.array(Source).optional(),
  states: z.array(State).min(1),
  horizon: text,
  non_goals: z.array(z.string()).optional(),
  diagnosis: Settled.extend({ leverage: text }).optional(),
  approach: Settled.extend({ not_doing: z.array(z.string()).optional() }).optional(),
  solutions: z.array(Solution).optional(),
  assumptions: z.array(Assumption).optional(),
  signals: z.array(Signal).optional(),
  handoffs: z.array(Handoff).optional(),
  decisions: z.array(Decision).optional(),
  evidence: z.array(Evidence).optional(),
  open_questions: z.array(Question).optional(),
  health: Health.optional(),
  log: z.array(LogEntry).optional(),
});

export type StrategyRecord = z.infer<typeof Record>;
export type StateItem = z.infer<typeof State>;
export type SolutionItem = z.infer<typeof Solution>;
export type Component = (typeof COMPONENTS)[number];
export type Maturity = (typeof MATURITY)[number];

/** Each list of items in the record, with the ID prefix its items use. */
export const LISTS = {
  sources: "SRC",
  solutions: "SOL",
  assumptions: "ASM",
  signals: "SIG",
  handoffs: "HAND",
  decisions: "DEC",
  evidence: "EVID",
  open_questions: "Q",
} as const;
export type ListKey = keyof typeof LISTS | "states";

export const STATE_PREFIX: Record<(typeof STATE_KINDS)[number], string> = {
  now: "NOW",
  milestone: "MS",
  goal: "GOAL",
  risk: "RISK",
};

export const Playbook = z.looseObject({
  schema: z.literal("strategy-playbook/1"),
  name: z.string(),
  summary: text,
  fits_when: text,
  how: text,
  why: text,
  assumptions: z.array(z.looseObject({ text: z.string(), test: text })).optional(),
  signals: z.array(z.string()).optional(),
  track_record: z
    .array(z.looseObject({ strategy: text, date: date.optional(), result: text, lesson: text }))
    .optional(),
});
export type PlaybookItem = z.infer<typeof Playbook>;
