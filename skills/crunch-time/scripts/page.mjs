#!/usr/bin/env node
// Turns a decisions file into the crunch-time page. No dependencies.
//   page.mjs check <decisions.json>
//   page.mjs build <decisions.json> <out.html>   (Claude artifact)
//   page.mjs serve <decisions.json> [--port 4747]
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const template = join(dirname(fileURLToPath(import.meta.url)), "../assets/page.html");

function problems(state) {
  const out = [], ids = new Set();
  const need = (ok, msg) => ok || out.push(msg);
  need(state.title, "the page needs a title");
  need(Array.isArray(state.decisions), "decisions must be a list");
  for (const d of state.decisions ?? []) {
    const at = d.id ?? d.title;
    need(/^[A-Za-z][\w-]*$/.test(d.id ?? ""), `${at}: id must look like D1`);
    need(!ids.has(d.id), `${at}: id is used twice`);
    ids.add(d.id);
    need(d.title && d.context, `${at}: needs a title and context`);
    need(["open", "settled", "deferred"].includes(d.status), `${at}: status must be open, settled or deferred`);
    if (d.status === "settled") {
      need(d.answer, `${at}: a settled decision needs an answer`);
      const codes = state.decisions.flatMap((x) => [x.id, ...(x.actions ?? []).map((a) => a.id)]);
      need(!(d.answer ?? "").split(/[^\w-]+/).some((word) => codes.includes(word)), `${at}: the answer must say what was decided in words, not decision or action IDs`);
      need(d.outcome, `${at}: a settled decision needs an outcome`);
      if (d.actions) need(Array.isArray(d.approved) && d.approved.every((id) => d.actions.some((a) => a.id === id)), `${at}: "approved" must list the IDs of the approved actions`);
      else need(d.choice === undefined || d.options?.some((o) => o.label === d.choice), `${at}: "choice" must match an option's label`);
    }
    if (d.actions) need(d.actions.length && d.actions.every((a) => a.id && a.target && a.change && a.why), `${at}: every action needs id, target, change and why`);
    else {
      need(d.recommendation, `${at}: needs a recommendation with its reason`);
      need(d.options?.length >= 2 && d.options.every((o) => o.label && o.consequence), `${at}: needs two or more options, each with a label and consequence`);
      need(d.options?.filter((o) => o.recommended).length === 1, `${at}: mark exactly one option as recommended`);
    }
  }
  for (const d of state.decisions ?? []) for (const id of d.after ?? []) need(ids.has(id), `${d.id}: "after" names unknown decision ${id}`);
  const html = (state.decisions ?? [])
    .flatMap((d) => [d.context, d.recommendation, d.outcome, ...(d.discussion ?? []).filter((m) => m.from !== "user").map((m) => m.text)])
    .join("\n");
  need(!/<(script|iframe|object|embed|form)\b|<[^>]*\son\w+\s*=|javascript:/i.test(html), "content can't contain scripts, event handlers, frames or forms; escape quoted source text");
  return out;
}

function render(file, host) {
  const state = JSON.parse(readFileSync(file, "utf8"));
  const bad = problems(state);
  if (bad.length) throw new Error(bad.join("\n"));
  const title = `🫵 /crunch-time: ${state.title}`.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const page = readFileSync(template, "utf8")
    .replace("<title>Decisions</title>", () => `<title>${title}</title>`)
    .replace("/*HOST*/", host)
    .replace("/*STATE*/null", () => JSON.stringify(state).replace(/</g, "\\u003c"));
  return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">\n${page.replace(
    "</title>",
    '</title>\n<meta name="claude:search" content="A decision page. A person reads each open decision with its context and recommendation, picks an option or writes a reply, then sends the answers to the agent.">',
  ).replace("</style>", "</style></head><body>")}</body></html>\n`;
}

function serve(file, port) {
  const answers = join(dirname(file), "answers.jsonl");
  const server = createServer((req, res) => {
    const own = [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`];
    const send = (code, type, body) => res.writeHead(code, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" }).end(body);
    // Answers can approve work, so other websites must not be able to read the page or post to it.
    if (!own.includes(req.headers.host)) return send(403, "text/plain", "Forbidden");
    if (req.method === "POST" && req.url === "/answers") {
      if (!own.some((h) => req.headers.origin === `http://${h}`)) return send(403, "text/plain", "Forbidden");
      let body = "";
      req.on("data", (c) => (body += c)).on("end", () => {
        const { text } = JSON.parse(body);
        appendFileSync(answers, JSON.stringify({ at: new Date().toISOString(), text }) + "\n");
        console.log(`ANSWERS ${JSON.stringify(text)}`);
        send(200, "text/plain", "ok");
      });
      return;
    }
    if (req.url === "/version") return send(200, "text/plain", readFileSync(file, "utf8"));
    if (req.url !== "/") return send(404, "text/plain", "Not found");
    try {
      send(200, "text/html", render(file, "local"));
    } catch (e) {
      send(500, "text/plain", e.message);
    }
  });
  server.on("error", (e) => {
    if (e.code !== "EADDRINUSE" || port === 0) throw e;
    port = 0;
    server.listen(0, "127.0.0.1");
  });
  server.on("listening", () => console.log(`PAGE http://127.0.0.1:${server.address().port}/`));
  server.listen(port, "127.0.0.1");
}

const [command, file, ...rest] = process.argv.slice(2);
const flag = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
try {
  if (command === "build" && file && rest[0]) {
    writeFileSync(rest[0], render(file, "claude"));
    console.log(`Wrote ${rest[0]}`);
  } else if (command === "check" && file) {
    render(file, "local");
    console.log("OK");
  } else if (command === "serve" && file) {
    render(file, "local");
    serve(file, Number(flag("--port") ?? 4747));
  } else throw new Error("Usage: page.mjs check <decisions.json>\n       page.mjs build <decisions.json> <out.html>\n       page.mjs serve <decisions.json> [--port 4747]");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
