// Map app: draws one strategy record as states (nodes) joined by solutions (edges). Read only.
import { App } from "@modelcontextprotocol/ext-apps";

type Rec = any;
type Data = { path?: string; record: Rec; catch_up?: any };

const KIND_LABEL: Record<string, string> = { now: "Where you are now", milestone: "Milestone", goal: "Goal", risk: "Risk" };
const STAGE_STYLE: Record<string, { color: string; dash: string }> = {
  chosen: { color: "var(--chosen)", dash: "" },
  considered: { color: "var(--considered)", dash: "6 4" },
  rejected: { color: "var(--rejected)", dash: "2 4" },
  superseded: { color: "var(--idea)", dash: "2 4" },
};
const NODE_W = 170, NODE_H = 54, COL_GAP = 160, ROW_GAP = 34, PAD = 40;

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

let data: Data | undefined;
let selected: string | undefined;

// ---- layout ----------------------------------------------------------------

/** Columns by longest path from NOW over the drawn solutions; goals go in the last column, risks in a row below. */
function layout(rec: Rec, sols: any[]) {
  const states: any[] = rec.states.filter((s: any) => !s.superseded_by || showRejected());
  const depth = new Map<string, number>([["NOW", 0]]);
  for (let i = 0; i < states.length; i++) {
    for (const s of sols) {
      const d = Math.max(...s.from.map((f: string) => depth.get(f) ?? -Infinity));
      if (d === -Infinity) continue;
      for (const t of s.to) if ((depth.get(t) ?? -1) < d + 1) depth.set(t, d + 1);
    }
  }
  const main = states.filter((s) => s.kind !== "risk");
  const maxDepth = Math.max(1, ...main.filter((s) => s.kind !== "goal").map((s) => depth.get(s.id) ?? 1));
  const col = (s: any) => (s.kind === "now" ? 0 : s.kind === "goal" ? maxDepth + 1 : Math.min(depth.get(s.id) ?? 1, maxDepth));
  const columns = new Map<number, any[]>();
  for (const s of main) columns.set(col(s), [...(columns.get(col(s)) ?? []), s]);
  const tallest = Math.max(...[...columns.values()].map((c) => c.length));
  const pos = new Map<string, { x: number; y: number }>();
  for (const [c, items] of columns) {
    const offset = ((tallest - items.length) * (NODE_H + ROW_GAP)) / 2;
    items.forEach((s, i) => pos.set(s.id, { x: PAD + c * (NODE_W + COL_GAP), y: PAD + offset + i * (NODE_H + ROW_GAP) }));
  }
  const riskY = PAD + tallest * (NODE_H + ROW_GAP) + 10;
  states.filter((s) => s.kind === "risk").forEach((s, i) => pos.set(s.id, { x: PAD + (1 + i) * (NODE_W + COL_GAP) - COL_GAP / 2, y: riskY }));
  const width = PAD * 2 + (maxDepth + 2) * (NODE_W + COL_GAP) - COL_GAP;
  const height = Math.max(...[...pos.values()].map((p) => p.y)) + NODE_H + PAD;
  return { states, pos, width, height };
}

const showRejected = () => ($("showRejected") as HTMLInputElement).checked;

// ---- render ----------------------------------------------------------------

function render() {
  if (!data) return;
  const rec = data.record;
  $("title").textContent = rec.title;
  renderProgress(data.catch_up);

  const drawn = (rec.solutions ?? []).filter(
    (s: any) => s.stage !== "idea" && s.from.length && s.to.length && (showRejected() || (s.stage !== "rejected" && s.stage !== "superseded")),
  );
  const { states, pos, width, height } = layout(rec, drawn);
  const colorOf = (k: string) => `var(--${k})`;

  // Alternatives share a start and end, so fan them out instead of drawing them on top of each other.
  const pairs = drawn.flatMap((s: any) => s.from.flatMap((f: string) => s.to.map((t: string) => ({ s, f, t }))));
  const siblings = (f: string, t: string) => pairs.filter((p: any) => p.f === f && p.t === t);
  const edges = pairs.map(({ s, f, t }: any) => {
        const a = pos.get(f), b = pos.get(t);
        if (!a || !b) return "";
        const group = siblings(f, t);
        const bend = (group.findIndex((p: any) => p.s === s) - (group.length - 1) / 2) * 44;
        const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2;
        const back = x2 <= x1;
        const [sx, ex] = back ? [a.x + NODE_W / 2, b.x + NODE_W / 2] : [x1, x2];
        const [sy, ey] = back ? [a.y + NODE_H, b.y] : [y1, y2];
        const mx = (sx + ex) / 2;
        const d = back
          ? `M${sx},${sy} C${sx + bend},${sy + 40} ${ex + bend},${ey - 40} ${ex},${ey}`
          : `M${sx},${sy} C${mx},${sy + bend * 1.6} ${mx},${ey + bend * 1.6} ${ex},${ey}`;
        const st = STAGE_STYLE[s.stage];
        return `<g class="edge${selected === s.id ? " selected" : ""}" data-id="${esc(s.id)}">
          <path class="hit" d="${d}"/>
          <path d="${d}" stroke="${st.color}" stroke-dasharray="${st.dash}" marker-end="url(#arrow-${s.stage})"/>
          <text x="${mx}" y="${(sy + ey) / 2 + bend * 1.2 - 6}" text-anchor="middle">${esc(s.name)}</text></g>`;
  });

  const nodes = states.map((s: any) => {
    const p = pos.get(s.id)!;
    const name = s.name.length > 26 ? s.name.slice(0, 25) + "…" : s.name;
    return `<g class="node${selected === s.id ? " selected" : ""}" data-id="${esc(s.id)}" transform="translate(${p.x},${p.y})">
      <rect width="${NODE_W}" height="${NODE_H}" stroke="${colorOf(s.kind)}" ${s.kind === "goal" ? 'stroke-width="2.5"' : ""}/>
      <text class="kind" x="10" y="18">${esc(KIND_LABEL[s.kind])}${s.status === "decided" ? " · decided" : ""}</text>
      <text x="10" y="38"><title>${esc(s.name)}</title>${esc(name)}</text></g>`;
  });

  const markers = Object.entries(STAGE_STYLE)
    .map(([k, v]) => `<marker id="arrow-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${v.color}"/></marker>`)
    .join("");
  $("canvas").innerHTML = `<svg width="${width}" height="${height}" role="img" aria-label="Strategy map"><defs>${markers}</defs>${edges.join("")}${nodes.join("")}</svg>`;

  const ideas = (rec.solutions ?? []).filter((s: any) => s.stage === "idea" || (!s.from.length || !s.to.length) && s.stage !== "rejected");
  $("ideas").innerHTML = ideas.length
    ? `<h2>Ideas not yet placed</h2>${ideas.map((i: any) => `<button data-id="${esc(i.id)}">${esc(i.name)}</button>`).join("")}`
    : "";

  for (const el of document.querySelectorAll<HTMLElement>("[data-id]")) {
    el.onclick = () => {
      selected = el.dataset.id;
      render();
    };
  }
  renderDetail();
}

function renderProgress(c: any) {
  if (!c) return void ($("progress").innerHTML = "");
  const weakest = c.weakest_link?.component;
  $("progress").innerHTML = c.progress
    .map((p: any) => `<div class="chip${p.component === weakest ? " weakest" : ""}" title="${p.component === weakest ? "Weakest link" : ""}"><b>${p.icon} ${esc(p.label)}</b><span>${esc(p.specifics)}</span></div>`)
    .join("");
}

// ---- detail panel ----------------------------------------------------------

function renderDetail() {
  const rec = data!.record;
  const panel = $("detail");
  if (!selected) return;
  const byId = (id: string) =>
    rec.states.find((s: any) => s.id === id) ??
    ["solutions", "assumptions", "signals", "handoffs", "evidence", "decisions"].map((l) => (rec[l] ?? []).find((i: any) => i.id === id)).find(Boolean);
  const nameOf = (id: string) => byId(id)?.name ?? (id === "diagnosis" || id === "approach" ? id : "unknown item");
  const list = (title: string, items: string[]) => (items.length ? `<h3>${title}</h3><ul>${items.join("")}</ul>` : "");
  const evidence = (id: string) => [
    ...(rec.evidence ?? []).filter((e: any) => e.supports?.includes(id)).map((e: any) => `<li>For: <b>${esc(e.name)}</b>. ${esc(e.summary)} <span class="meta">${esc(e.kind ?? "")} ${esc(e.date)}</span></li>`),
    ...(rec.evidence ?? []).filter((e: any) => e.challenges?.includes(id)).map((e: any) => `<li>Against: <b>${esc(e.name)}</b>. ${esc(e.summary)} <span class="meta">${esc(e.kind ?? "")} ${esc(e.date)}</span></li>`),
  ];
  const decisions = (id: string) =>
    (rec.decisions ?? [])
      .filter((d: any) => id in (d.changes ?? {}))
      .map((d: any) => `<li><b>${esc(d.name)}</b> (${esc(d.date)}, ${esc(d.decided_by)}): ${esc(d.choice)}${d.reasons ? `. ${esc(d.reasons)}` : ""}${d.dissent ? `<br><span class="meta">Dissent: ${esc(d.dissent.view)}</span>` : ""}</li>`);
  const signals = (id: string) =>
    (rec.signals ?? []).filter((s: any) => s.watches.includes(id)).map((s: any) => `<li><b>${esc(s.name)}</b>: when ${esc(s.threshold)}, ${esc(s.response)}${s.review_by ? ` <span class="meta">review by ${esc(s.review_by)}</span>` : ""}</li>`);

  const item = byId(selected);
  if (!item) return void (panel.innerHTML = `<p class="empty">That item is no longer in the record.</p>`);

  if (rec.states.includes(item)) {
    const solsIn = (rec.solutions ?? []).filter((s: any) => s.to.includes(item.id));
    const solsOut = (rec.solutions ?? []).filter((s: any) => s.from.includes(item.id));
    const sol = (s: any) => `<li><a href="#" data-id="${esc(s.id)}">${esc(s.name)}</a> <span class="pill" style="color:${STAGE_STYLE[s.stage]?.color ?? "var(--idea)"}">${s.stage}</span></li>`;
    panel.innerHTML = `<h2>${esc(item.name)}</h2>
      <div class="meta">${esc(KIND_LABEL[item.kind])}${item.aim ? ` · ${item.aim === "maintain" ? "must keep holding" : "to reach"}` : ""}${item.status ? ` · ${item.status}` : ""}</div>
      <p>${esc(item.summary)}</p>
      ${list("Conditions", (item.conditions ?? []).map((c: any) => `<li>${esc(c.text)} <span class="meta">${esc(c.basis ?? "")}</span></li>`))}
      ${list("Ways in", solsIn.map(sol))}${list("Ways on", solsOut.map(sol))}
      ${list("Watched by", signals(item.id))}${list("Evidence", evidence(item.id))}${list("Decisions", decisions(item.id))}`;
  } else {
    const needs = (item.needs ?? []).map(byId).filter(Boolean);
    panel.innerHTML = `<h2>${esc(item.name)}</h2>
      <div class="meta"><span class="pill" style="color:${STAGE_STYLE[item.stage]?.color ?? "var(--idea)"}">${item.stage}</span>
        ${item.from?.length ? ` ${item.from.map(nameOf).map(esc).join(" + ")} → ${item.to.map(nameOf).map(esc).join(" + ")}` : " not placed yet"}</div>
      <p>${esc(item.summary)}</p>
      ${item.how ? `<h3>How</h3><p>${esc(item.how)}</p>` : ""}${item.why ? `<h3>Why it should work</h3><p>${esc(item.why)}</p>` : ""}
      ${item.cost ? `<h3>Cost</h3><p>${esc(item.cost)}</p>` : ""}${item.reason ? `<h3>Why ${item.stage}</h3><p>${esc(item.reason)}</p>` : ""}
      ${list("What must be true", needs.map((a: any) => `<li><b>${esc(a.name)}</b>${a.critical ? " (critical)" : ""}: ${esc(a.summary)} <span class="meta">${esc(a.status ?? "open")} · ${esc(a.basis ?? "")}</span>${evidence(a.id).length ? `<ul>${evidence(a.id).join("")}</ul>` : ""}</li>`))}
      ${list("Evidence", evidence(item.id))}${list("Decisions", decisions(item.id))}
      ${list("Handed off as", (rec.handoffs ?? []).filter((h: any) => h.covers.includes(item.id)).map((h: any) => `<li><b>${esc(h.name)}</b>${h.owner ? ` to ${esc(h.owner)}` : ""}</li>`))}
      ${item.playbook ? `<p class="meta">From the playbook ${esc(item.playbook)}</p>` : ""}`;
  }
  for (const a of panel.querySelectorAll<HTMLElement>("[data-id]")) {
    a.onclick = (e) => {
      e.preventDefault();
      selected = a.dataset.id;
      render();
    };
  }
}

// ---- wiring ----------------------------------------------------------------

function receive(d: any) {
  if (!d?.record) return;
  data = d;
  render();
}

$("showRejected").onchange = render;

const preview = (globalThis as any).STRATEGY_DATA;
if (preview) {
  receive(preview);
} else {
  const app = new App({ name: "Strategy map", version: "0.1.0" });
  app.ontoolresult = (params: any) => receive(params.structuredContent);
  await app.connect();
  const refresh = $("refresh");
  refresh.hidden = false;
  refresh.onclick = async () => {
    if (!data?.path) return;
    const result = await app.callServerTool({ name: "show_map", arguments: { path: data.path } });
    receive(result.structuredContent);
  };
}
