// Health: structural gaps, the weakest link, and the catch-up an agent gives at the start of a session.
// Maturity ratings are the agent's judgement; this module only reports facts and applies the ranking rule.
import { COMPONENTS, type Component, type Maturity, type StrategyRecord } from "./schema.js";
import { today } from "./store.js";

export type Gap = { component: Component; item?: string; gap: string };

const RANK: Record<Maturity, number> = { absent: 0, stale: 0, stated: 1, challenged: 2, evidenced: 3 };

export const PROGRESS_ICON: Record<Maturity, string> = {
  absent: "⚪",
  stated: "🟡",
  challenged: "✅",
  evidenced: "✅",
  stale: "⚠️",
};

export const COMPONENT_LABEL: Record<Component, string> = {
  goals: "Goals",
  diagnosis: "Diagnosis",
  solutions: "Solutions",
  stress_test: "Stress test",
  choice: "Choice",
  signals: "Signals",
  handoffs: "Hand-offs",
};

export function maturity(r: StrategyRecord): Record<Component, Maturity> {
  return Object.fromEntries(COMPONENTS.map((c) => [c, (r.health as any)?.[c] ?? "absent"])) as Record<Component, Maturity>;
}

/** Lowest maturity wins, with absent and stale equally low; ties go to the component further upstream. */
export function weakestLink(m: Record<Component, Maturity>): Component {
  return COMPONENTS.reduce((weakest, c) => (RANK[m[c]] < RANK[m[weakest]] ? c : weakest), COMPONENTS[0]);
}

const live = <T extends { superseded_by?: string; stage?: string; status?: string }>(items: T[] | undefined) =>
  (items ?? []).filter((i) => !i.superseded_by && i.stage !== "superseded" && i.status !== "superseded");

export function goals(r: StrategyRecord) {
  return live(r.states.filter((s) => s.kind === "goal"));
}

/** Goals reachable from NOW by following chosen solutions. A chosen solution with several `from` states needs all of them. */
export function planReaches(r: StrategyRecord): Set<string> {
  const reached = new Set(["NOW"]);
  const chosen = (r.solutions ?? []).filter((s) => s.stage === "chosen");
  for (let grew = true; grew; ) {
    grew = false;
    for (const s of chosen) {
      if (s.from.length && s.from.every((f) => reached.has(f))) {
        for (const t of s.to) if (!reached.has(t)) (reached.add(t), (grew = true));
      }
    }
  }
  return reached;
}

export function gaps(r: StrategyRecord): Gap[] {
  const out: Gap[] = [];
  const add = (component: Component, gap: string, item?: string) => out.push({ component, gap, item });
  const solutions = live(r.solutions);
  const assumptions = live(r.assumptions);

  const gs = goals(r);
  if (!gs.length) add("goals", "no goals yet");
  for (const g of gs) {
    if (!g.conditions?.length) add("goals", "has no checkable conditions", g.id);
    if (!r.horizon) add("goals", "has no horizon", g.id);
  }
  if (gs.length && !r.non_goals?.length) add("goals", "no non-goals recorded");

  const now = r.states.find((s) => s.kind === "now");
  if (!now?.conditions?.length) add("diagnosis", "where you are now has no conditions", "NOW");
  if (!r.diagnosis?.text) add("diagnosis", "no diagnosis yet");
  else if (!r.diagnosis.leverage) add("diagnosis", "the diagnosis names no leverage point");

  for (const g of gs.filter((g) => g.aim !== "maintain")) {
    const toward = solutions.filter((s) => s.to.includes(g.id) && s.stage !== "idea" && s.stage !== "rejected");
    if (!toward.length) add("solutions", "no solution leads to this goal yet", g.id);
  }
  const ideas = solutions.filter((s) => s.stage === "idea");
  if (ideas.length) add("solutions", `${ideas.length} idea(s) not yet evaluated`);
  for (const s of solutions.filter((s) => s.stage === "considered" || s.stage === "chosen")) {
    if (!s.needs?.length) add("stress_test", "states no assumptions", s.id);
  }
  if (solutions.length && !r.states.some((s) => s.kind === "risk")) add("stress_test", "no risks recorded");

  if (gs.length && !r.approach?.text) add("choice", "no approach yet");
  else if (r.approach?.text && !r.approach.not_doing?.length) add("choice", "the approach says no to nothing");
  const reached = planReaches(r);
  for (const g of gs.filter((g) => g.aim !== "maintain")) {
    if (!reached.has(g.id)) add("choice", "the chosen plan doesn't reach this goal yet", g.id);
  }

  const watched = new Set((r.signals ?? []).flatMap((s) => s.watches));
  for (const a of assumptions.filter((a) => a.critical && a.status !== "failed")) {
    if (!watched.has(a.id) && !a.test) add("signals", "critical assumption has no test or signal", a.id);
  }
  for (const s of r.signals ?? []) {
    if (!s.threshold || !s.response) add("signals", "needs a threshold and a response", s.id);
    if (s.review_by && s.review_by < today()) add("signals", `review was due ${s.review_by}`, s.id);
  }

  const covered = new Set((r.handoffs ?? []).flatMap((h) => h.covers));
  const chosen = solutions.filter((s) => s.stage === "chosen");
  if (chosen.length && !chosen.some((s) => covered.has(s.id))) add("handoffs", "no chosen solution is packaged for an owner yet");

  return out;
}

/** What's waiting on the decision owners: proposals, goals not yet decided, and questions for them. */
export function waiting(r: StrategyRecord): { item: string; name: string; why: string }[] {
  const out: { item: string; name: string; why: string }[] = [];
  const owners = new Set(r.owners);
  for (const g of goals(r)) if (g.status === "proposed") out.push({ item: g.id, name: g.name, why: "goal waiting for a decision" });
  for (const key of ["diagnosis", "approach"] as const) {
    if (r[key]?.text && r[key]?.status === "proposed") out.push({ item: key, name: key, why: `${key} waiting for a decision` });
  }
  for (const s of live(r.solutions)) {
    if (s.proposed_by && s.stage !== "idea" && s.stage !== "chosen" && s.stage !== "rejected") {
      out.push({ item: s.id, name: s.name, why: `proposed by ${s.proposed_by}` });
    }
  }
  for (const q of r.open_questions ?? []) {
    if (!q.superseded_by && (!q.for || owners.has(q.for) || /user|owner/i.test(q.for))) {
      out.push({ item: q.id, name: q.name, why: q.summary ?? "open question" });
    }
  }
  for (const a of live(r.assumptions)) if (a.status === "failed") out.push({ item: a.id, name: a.name, why: "assumption failed: " + (a.if_false ?? "") });
  return out;
}

export function progress(r: StrategyRecord) {
  const m = maturity(r);
  const sols = live(r.solutions);
  const gs = goals(r);
  const achieve = gs.filter((g) => g.aim !== "maintain");
  const covered = achieve.filter((g) => sols.some((s) => s.to.includes(g.id) && (s.stage === "considered" || s.stage === "chosen")));
  const reached = planReaches(r);
  const crit = live(r.assumptions).filter((a) => a.critical);
  const overdue = (r.signals ?? []).filter((s) => s.review_by && s.review_by < today());
  const count = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const specifics: Record<Component, string> = {
    goals: gs.length ? `${count(gs.length, "goal")}, ${gs.filter((g) => g.status === "decided").length} decided` : "None",
    diagnosis: r.diagnosis?.text ? (r.diagnosis.status === "decided" ? "Decided" : "Provisional") : "Not started",
    solutions: sols.length
      ? `${covered.length}/${achieve.length} goals covered, ${count(sols.filter((s) => s.stage === "idea").length, "idea")} parked`
      : "None",
    stress_test: `${count(r.states.filter((s) => s.kind === "risk").length, "risk")}, ${count(crit.length, "critical assumption")}`,
    choice: sols.some((s) => s.stage === "chosen")
      ? `Plan reaches ${achieve.filter((g) => reached.has(g.id)).length}/${achieve.length} goals`
      : "No plan yet",
    signals: r.signals?.length ? `${count(r.signals.length, "signal")}${overdue.length ? `, ${overdue.length} overdue` : ""}` : "None",
    handoffs: r.handoffs?.length ? count(r.handoffs.length, "hand-off") : "None",
  };
  return COMPONENTS.map((c) => ({ component: c, label: COMPONENT_LABEL[c], maturity: m[c], icon: PROGRESS_ICON[m[c]], specifics: specifics[c] }));
}

export function catchUp(r: StrategyRecord) {
  const m = maturity(r);
  const computed = weakestLink(m);
  return {
    progress: progress(r),
    waiting_on_owners: waiting(r),
    weakest_link: { component: r.health?.weakest_link ?? computed, computed, why: r.health?.why ?? "" },
    gaps: gaps(r),
    last_session: r.log?.at(-1),
  };
}
