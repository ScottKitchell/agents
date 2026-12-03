// Writes a standalone copy of the map with one record embedded, for hosts that can't show MCP apps.
// Usage: npm run preview -- <record.yaml> [out.html]
import { readFileSync, writeFileSync } from "node:fs";
import { readRecord } from "../src/store.js";
import { catchUp } from "../src/health.js";

const [path, out = path.replace(/\.ya?ml$/, "") + ".map.html"] = process.argv.slice(2);
if (!path) throw new Error("usage: npm run preview -- <record.yaml> [out.html]");
const record = readRecord(path);
const data = JSON.stringify({ record, catch_up: catchUp(record) }).replace(/</g, "\\u003c");
const html = readFileSync(new URL("../dist/map.html", import.meta.url), "utf8").replace(
  '<script type="module">',
  `<script>globalThis.STRATEGY_DATA = ${data};</script>\n<script type="module">`,
);
writeFileSync(out, html);
console.log(`wrote ${out}`);
