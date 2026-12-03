// Record store: reads and writes one YAML record by path, holding nothing between calls.
import { existsSync, readFileSync, renameSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import YAML from "yaml";
import type { StrategyRecord } from "./schema.js";
import { validate } from "./validate.js";

export class RecordError extends Error {
  constructor(public errors: string[]) {
    super(errors.join("\n"));
  }
}

export function readRecord(path: string): StrategyRecord {
  const file = resolve(path);
  if (!existsSync(file)) throw new RecordError([`no strategy record at ${file}`]);
  const result = validate(YAML.parse(readFileSync(file, "utf8")));
  if (!result.ok) throw new RecordError([`the record at ${file} is invalid:`, ...result.errors]);
  return result.record;
}

/** Write atomically: to a temporary file, then rename over the record. */
export function writeRecord(path: string, record: StrategyRecord): void {
  const file = resolve(path);
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, YAML.stringify(record, { lineWidth: 0 }));
  renameSync(tmp, file);
}

/**
 * Apply one change: re-read the record, change a copy, validate it against the
 * original, and write only if it is valid. Returns what the change returned.
 */
export function change<T>(path: string, fn: (r: StrategyRecord) => T): { record: StrategyRecord; result: T } {
  const before = readRecord(path);
  const draft = structuredClone(before);
  const result = fn(draft);
  draft.updated = today();
  const checked = validate(draft, before);
  if (!checked.ok) throw new RecordError(checked.errors);
  writeRecord(path, checked.record);
  return { record: checked.record, result };
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
