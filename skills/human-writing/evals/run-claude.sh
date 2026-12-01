#!/bin/bash
# Claude Code adapter: runs one case in a fresh headless session.
# Usage: run-claude.sh <input-file> <target|baseline> <trial> <outdir>
# Safe mode drops CLAUDE.md, skills and plugins, so neither arm sees the author's
# personal instructions; the target arm gets SKILL.md as a system prompt instead.
set -u
input=$1; arm=$2; trial=$3; out=$4
skill=$(cd "$(dirname "$0")/.." && pwd)
id=$(basename "$input" .md)
prompt=$(awk '/^# What the user actually/{exit} {print}' "$input")
work=$(mktemp -d)   # outputs the agent writes to files land here; keep them for labelling
args=(-p --safe-mode --model opus --output-format json)
if [ "$arm" = target ]; then
  args+=(--add-dir "$skill" --allowedTools "Read"
    --append-system-prompt "The human-writing skill is loaded for this task because the user's request matches it. Its instructions follow; reference files it links to are in $skill/references/.

$(cat "$skill/SKILL.md")")
fi
mkdir -p "$out"
(cd "$work" && timeout 600 claude "${args[@]}" "$prompt") > "$out/$id.$arm.$trial.json" 2> "$out/$id.$arm.$trial.err"
echo "$id $arm $trial -> $out (files written: $work)"
