// The overview: the people-facing page written from the record, as presenting.md describes. Never shows IDs.
import type { StrategyRecord } from "./schema.js";
import { goals, progress, waiting } from "./health.js";

const visible = (r: StrategyRecord) =>
  (r.solutions ?? []).filter((s) => s.stage === "chosen" || s.stage === "considered");

const nodeId = (id: string) => id.replace(/[^A-Za-z0-9]/g, "_");
const label = (s: string) => s.replace(/"/g, "'");

export function mermaidMap(r: StrategyRecord): string {
  const sols = visible(r);
  const used = new Set(["NOW", ...sols.flatMap((s) => [...s.from, ...s.to]), ...goals(r).map((g) => g.id)]);
  for (const s of r.states) if (s.kind === "risk" && !s.superseded_by) used.add(s.id);
  const lines = ["flowchart LR"];
  for (const s of r.states.filter((s) => used.has(s.id))) {
    const text = s.kind === "risk" ? `Risk: ${s.name}` : s.kind === "now" ? `Where we are now: ${s.name}` : s.name;
    lines.push(`  ${nodeId(s.id)}${s.kind === "goal" ? `(["${label(text)}"])` : `["${label(text)}"]`}`);
  }
  for (const s of sols) {
    const arrow = s.stage === "chosen" ? "-->" : "-.->";
    for (const f of s.from) for (const t of s.to) lines.push(`  ${nodeId(f)} ${arrow}|"${label(s.name)}"| ${nodeId(t)}`);
  }
  return lines.join("\n");
}

/** An indented list from where you are now, for hosts that can't render the map. */
export function textMap(r: StrategyRecord): string {
  const sols = visible(r);
  const name = (id: string) => r.states.find((s) => s.id === id)?.name ?? id;
  const lines: string[] = [`Where we are now: ${name("NOW")}`];
  const walk = (from: string, depth: number, seen: Set<string>) => {
    for (const s of sols.filter((s) => s.from.includes(from))) {
      for (const t of s.to) {
        const mark = s.stage === "chosen" ? "→" : "⇢ (considered)";
        lines.push(`${"  ".repeat(depth)}${mark} ${s.name} → ${name(t)}`);
        if (!seen.has(t)) walk(t, depth + 1, new Set([...seen, t]));
      }
    }
  };
  walk("NOW", 1, new Set(["NOW"]));
  const ideas = (r.solutions ?? []).filter((s) => s.stage === "idea");
  if (ideas.length) lines.push("", "Ideas not yet placed:", ...ideas.map((i) => `- ${i.name}`));
  const risks = r.states.filter((s) => s.kind === "risk" && !s.superseded_by);
  if (risks.length) lines.push("", "Risks:", ...risks.map((s) => `- ${s.name}`));
  return lines.join("\n");
}

export function progressTable(r: StrategyRecord, focus?: string): string {
  const rows = progress(r);
  const head = rows.map((p) => `${p.component === focus ? "👉" : p.icon} ${p.label}`);
  return [`| ${head.join(" | ")} |`, `| ${rows.map(() => "---").join(" | ")} |`, `| ${rows.map((p) => p.specifics).join(" | ")} |`].join("\n");
}

export function renderOverview(r: StrategyRecord, story: string, focus?: string): string {
  const out: string[] = [`# ${r.title}`, ""];
  out.push("## The story so far", "", story.trim(), "");

  const wait = waiting(r);
  if (wait.length) out.push("## Waiting on you", "", ...wait.map((w) => `- **${w.name}**: ${w.why}`), "");

  out.push("## The map", "", "```mermaid", mermaidMap(r), "```", "");
  const ideas = (r.solutions ?? []).filter((s) => s.stage === "idea");
  if (ideas.length) out.push("Ideas not yet placed:", "", ...ideas.map((i) => `- **${i.name}**${i.summary ? `: ${i.summary}` : ""}`), "");

  out.push("## Progress", "", progressTable(r, focus), "");

  const crit = (r.assumptions ?? []).filter((a) => a.critical && !a.superseded_by);
  if (crit.length) {
    out.push("## What we're betting on", "");
    for (const a of crit) {
      const sig = (r.signals ?? []).find((s) => s.watches.includes(a.id));
      out.push(`- **${a.name}** (${a.status ?? "open"})${a.summary ? `: ${a.summary}` : ""}${sig ? ` Watched by **${sig.name}**.` : " Not watched yet."}`);
    }
    out.push("");
  }

  const recent = (r.decisions ?? []).slice(-3).reverse();
  if (recent.length) {
    out.push("## Recent decisions", "", ...recent.map((d) => `- **${d.name}** (${d.date}): ${d.choice}${d.reasons ? `. ${d.reasons}` : ""}`), "");
  }
  return out.join("\n");
}
