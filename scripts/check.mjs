#!/usr/bin/env node
// Enforces the mechanical rules in AGENTS.md and the agent-docs skill checks,
// so they don't need to live as prose. Run: node scripts/check.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const fail = (file, msg) => errors.push(`${relative(root, file) || "."}: ${msg}`);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules") continue;
    const path = join(dir, name);
    if (/\/evals\/(runs|private)$/.test(path)) continue; // git-ignored eval output
    out.push(path);
    if (statSync(path).isDirectory()) walk(path, out);
  }
  return out;
}

// Minimal frontmatter reader: top-level `key: value` lines and one level of nesting.
function frontmatter(file) {
  const match = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const data = {};
  let parent = null;
  for (const line of match[1].split("\n")) {
    const nested = line.match(/^\s+([\w-]+):\s*(.*)$/);
    const top = line.match(/^([\w-]+):\s*(.*)$/);
    if (top) {
      parent = top[1];
      data[parent] = top[2] === "" ? {} : top[2].replace(/^["']|["']$/g, "");
    } else if (nested && parent && typeof data[parent] === "object") {
      data[parent][nested[1]] = nested[2].replace(/^["']|["']$/g, "");
    }
  }
  return data;
}

const files = walk(root);

// Portability: AGENTS.md is canonical, no vendor-specific config directories.
for (const path of files) {
  const name = path.split("/").pop();
  if (name === "CLAUDE.md") fail(path, "use AGENTS.md, not a separate CLAUDE.md");
  if ([".claude", ".codex", ".cursor"].includes(name) && statSync(path).isDirectory())
    fail(path, "use .agents/ for shared config, not a vendor-specific directory");
}

// Skills: valid frontmatter, consistent manual-only adapters, listed in README.
const readme = readFileSync(join(root, "README.md"), "utf8");
const manualSuffix = "Use only when the user explicitly invokes this skill.";
for (const skill of readdirSync(join(root, "skills"))) {
  const dir = join(root, "skills", skill);
  if (!statSync(dir).isDirectory()) continue;
  const skillFile = join(dir, "SKILL.md");
  if (!existsSync(skillFile)) {
    fail(dir, "missing SKILL.md");
    continue;
  }
  const fm = frontmatter(skillFile);
  if (!fm) {
    fail(skillFile, "missing YAML frontmatter");
    continue;
  }
  if (fm.name !== skill) fail(skillFile, `name "${fm.name}" doesn't match folder "${skill}"`);
  if (!fm.description) fail(skillFile, "missing description");
  if (!fm.metadata?.author) fail(skillFile, "missing metadata.author");
  if ((fm.description ?? "").length > 1024) fail(skillFile, "description over 1,024 characters (the Agent Skills limit)");

  // Claude Code-only substitutions reach other harnesses as literal text.
  for (const entry of ["SKILL.md", "WORKFLOW.md"].map((f) => join(dir, f)).filter(existsSync)) {
    const prose = readFileSync(entry, "utf8").replace(/```(?!!)[\s\S]*?```/g, "");
    const shell = /(^|\s)!`/m.test(prose);
    if (shell || /\$ARGUMENTS|\$\{CLAUDE_/.test(prose.replace(/`[^`\n]*`/g, "")))
      fail(entry, "uses a Claude Code-only placeholder ($ARGUMENTS, ${CLAUDE_*}, or !`cmd`); write it portably");
  }

  const flag = fm["disable-model-invocation"] === "true";
  const yamlFile = join(dir, "agents", "openai.yaml");
  const yaml = existsSync(yamlFile) && /allow_implicit_invocation:\s*false/.test(readFileSync(yamlFile, "utf8"));
  const suffix = (fm.description ?? "").endsWith(manualSuffix);
  if (flag || yaml || suffix) {
    if (!flag) fail(skillFile, "manual-only adapter missing: disable-model-invocation: true");
    if (!yaml) fail(skillFile, "manual-only adapter missing: agents/openai.yaml with allow_implicit_invocation: false");
    if (!suffix) fail(skillFile, `manual-only adapter missing: description ending "${manualSuffix}"`);
  }

  if (!readme.includes(`(skills/${skill}/SKILL.md)`)) fail(join(root, "README.md"), `skill "${skill}" isn't listed`);
}

// Relative Markdown links resolve.
for (const path of files.filter((p) => p.endsWith(".md"))) {
  const text = readFileSync(path, "utf8").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const file = decodeURIComponent(target.split("#")[0]);
    if (!existsSync(resolve(dirname(path), file))) fail(path, `broken link: ${target}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("All checks passed.");
