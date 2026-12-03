// Playbook search: rank a library's playbooks against the goal or situation in front of the agent.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import YAML from "yaml";
import { Playbook, type PlaybookItem } from "./schema.js";

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);

/** The library location is resolved relative to the record, as record.md stores it. */
export function loadLibrary(location: string, recordPath: string): { file: string; playbook: PlaybookItem }[] {
  const root = resolve(dirname(resolve(recordPath)), location);
  if (!existsSync(root)) return [];
  const files = statSync(root).isDirectory()
    ? readdirSync(root).filter((f) => /\.ya?ml$/.test(f)).map((f) => join(root, f))
    : [root];
  return files.flatMap((file) => {
    const parsed = Playbook.safeParse(YAML.parse(readFileSync(file, "utf8")));
    return parsed.success ? [{ file, playbook: parsed.data }] : [];
  });
}

export function searchPlaybooks(library: { file: string; playbook: PlaybookItem }[], query: string, limit = 5) {
  const q = words(query);
  const score = (p: PlaybookItem) => {
    const field = (s: string | undefined, weight: number) => [...words(s ?? "")].filter((w) => q.has(w)).length * weight;
    return field(p.fits_when, 3) + field(p.name, 2) + field(p.summary, 2) + field(p.how, 1) + field(p.why, 1);
  };
  return library
    .map(({ file, playbook }) => ({ file, score: score(playbook), playbook }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ file, score, playbook: p }) => ({
      file,
      score,
      name: p.name,
      summary: p.summary,
      fits_when: p.fits_when,
      assumptions: p.assumptions ?? [],
      track_record: (p.track_record ?? []).map((t) => `${t.result ?? "?"}${t.lesson ? `: ${t.lesson}` : ""}`),
    }));
}
