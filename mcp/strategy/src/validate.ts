// Validator: the shape of strategy-record/4 plus the graph rules record.md states in prose.
import { LISTS, Record, SCHEMA, STATE_PREFIX, type StrategyRecord } from "./schema.js";

export type Result = { ok: true; record: StrategyRecord } | { ok: false; errors: string[] };

/** Every item in the record, keyed by ID, with the list it lives in. */
export function itemsById(r: StrategyRecord): Map<string, { list: string; item: any }> {
  const map = new Map<string, { list: string; item: any }>();
  for (const s of r.states) map.set(s.id, { list: "states", item: s });
  for (const list of Object.keys(LISTS) as (keyof typeof LISTS)[]) {
    for (const item of (r[list] as any[]) ?? []) map.set(item.id, { list, item });
  }
  return map;
}

function allIds(r: StrategyRecord): string[] {
  return [...r.states, ...(Object.keys(LISTS) as (keyof typeof LISTS)[]).flatMap((l) => (r[l] as any[]) ?? [])].map(
    (i) => i.id,
  );
}

/** Validate a record, and when `before` is given, check the write deleted nothing. */
export function validate(raw: unknown, before?: StrategyRecord): Result {
  if ((raw as any)?.schema !== SCHEMA) {
    return {
      ok: false,
      errors: [
        `schema is ${JSON.stringify((raw as any)?.schema)}, expected ${SCHEMA}. Migrate the record as record.md describes before using these tools.`,
      ],
    };
  }
  const parsed = Record.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "record"}: ${i.message}`) };
  }
  const r = parsed.data;
  const errors: string[] = [];
  const err = (m: string) => errors.push(m);

  // IDs: unique, right prefix, exactly one NOW.
  const seen = new Set<string>();
  for (const id of allIds(r)) {
    if (seen.has(id)) err(`${id}: ID used more than once`);
    seen.add(id);
  }
  for (const s of r.states) {
    const ok = s.kind === "now" ? s.id === "NOW" : new RegExp(`^${STATE_PREFIX[s.kind]}-\\d+$`).test(s.id);
    if (!ok) err(`${s.id}: a ${s.kind} state needs an ID like ${s.kind === "now" ? "NOW" : STATE_PREFIX[s.kind] + "-1"}`);
  }
  for (const [list, prefix] of Object.entries(LISTS)) {
    for (const item of ((r as any)[list] as any[]) ?? []) {
      if (!new RegExp(`^${prefix}-\\d+$`).test(item.id)) err(`${item.id}: items in ${list} need IDs like ${prefix}-1`);
    }
  }
  const nows = r.states.filter((s) => s.kind === "now");
  if (nows.length !== 1) err(`the record needs exactly one "now" state, found ${nows.length}`);

  // References resolve to the right kind of item.
  const byId = itemsById(r);
  const ref = (owner: string, field: string, ids: string[] | undefined, lists?: string[]) => {
    for (const id of ids ?? []) {
      const hit = byId.get(id);
      if (!hit) err(`${owner}.${field}: ${id} does not exist`);
      else if (lists && !lists.includes(hit.list)) err(`${owner}.${field}: ${id} is not in ${lists.join(" or ")}`);
    }
  };
  for (const s of r.states) {
    s.conditions?.forEach((c, i) => ref(s.id, `conditions[${i}].evidence`, c.evidence, ["evidence"]));
  }
  for (const s of r.solutions ?? []) {
    ref(s.id, "from", s.from, ["states"]);
    ref(s.id, "to", s.to, ["states"]);
    ref(s.id, "needs", s.needs, ["assumptions"]);
    ref(s.id, "with", s.with, ["solutions"]);
  }
  for (const s of r.signals ?? []) ref(s.id, "watches", s.watches, ["assumptions", "states"]);
  for (const h of r.handoffs ?? []) ref(h.id, "covers", h.covers, ["solutions"]);
  for (const e of r.evidence ?? []) {
    ref(e.id, "supports", e.supports);
    ref(e.id, "challenges", e.challenges);
  }
  for (const [id, { item }] of byId) if (item.superseded_by) ref(id, "superseded_by", [item.superseded_by]);
  r.log?.forEach((l, i) => ref(`log[${i}]`, "changes", l.changes));

  // Decisions: made by owners, and they change only things that exist.
  const settled = new Map<string, string>(); // item -> stage or status a decision set
  for (const d of r.decisions ?? []) {
    if (!r.owners.includes(d.decided_by)) err(`${d.id}: decided_by "${d.decided_by}" is not one of the owners`);
    for (const [target, to] of Object.entries(d.changes)) {
      if (target !== "diagnosis" && target !== "approach" && !byId.has(target)) err(`${d.id}.changes: ${target} does not exist`);
      settled.set(`${target}:${to}`, d.id);
    }
  }

  // Solution stages: considered needs a mechanism; settled stages need a decision.
  for (const s of r.solutions ?? []) {
    if (s.stage === "considered" && (!s.from.length || !s.to.length || !s.why)) {
      err(`${s.id}: a considered solution needs from, to, and why (its mechanism)`);
    }
    if ((s.stage === "chosen" || s.stage === "rejected" || s.stage === "superseded") && !settled.has(`${s.id}:${s.stage}`)) {
      err(`${s.id}: stage "${s.stage}" needs a decision whose changes set it; use record_decision`);
    }
    if (s.stage === "rejected" && !s.reason) err(`${s.id}: a rejected solution keeps the reason it lost`);
    if (s.stage === "superseded" && !s.superseded_by) err(`${s.id}: a superseded solution needs superseded_by`);
  }
  for (const g of r.states) {
    if (g.status === "decided" && !settled.has(`${g.id}:decided`)) err(`${g.id}: status "decided" needs a decision; use record_decision`);
    if (g.status === "superseded" && !g.superseded_by) err(`${g.id}: a superseded goal needs superseded_by`);
  }
  for (const key of ["diagnosis", "approach"] as const) {
    if (r[key]?.status === "decided" && !settled.has(`${key}:decided`)) err(`${key}: status "decided" needs a decision; use record_decision`);
  }

  // History: a write never removes an item.
  if (before) {
    const after = new Set(allIds(r));
    for (const id of allIds(before)) if (!after.has(id)) err(`${id} was removed; mark it superseded instead of deleting it`);
    if ((r.decisions?.length ?? 0) < (before.decisions?.length ?? 0)) err("decisions were removed");
    if ((r.log?.length ?? 0) < (before.log?.length ?? 0)) err("log entries were removed");
  }

  return errors.length ? { ok: false, errors } : { ok: true, record: r };
}

/** The next unused ID with this prefix. IDs are never reused, so this counts past the highest. */
export function nextId(r: StrategyRecord, prefix: string): string {
  const n = allIds(r)
    .map((id) => id.match(new RegExp(`^${prefix}-(\\d+)$`))?.[1])
    .filter(Boolean)
    .map(Number);
  return `${prefix}-${n.length ? Math.max(...n) + 1 : 1}`;
}
