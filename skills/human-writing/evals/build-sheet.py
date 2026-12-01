"""Build a blind labelling page from run results.

Usage: python3 build-sheet.py <out.html> <seed> <case>=<target.json>,<baseline.json> ...

Renders both arms the same way, so presentation doesn't give an arm away or sway a label:
a reply wrapped in a ```markdown fence is rendered rather than shown as code, and any .html
file the run wrote and named in its reply is shown inline. Writes <out>.key.json beside it.
"""
import html, json, os, random, re, sys

EVALS = os.path.dirname(os.path.abspath(__file__))


def unwrap_markdown_fence(text):
    # A deliverable returned as one ```markdown block reads better rendered.
    return re.sub(r"^(`{3,})(?:markdown|md)\n(.*?)\n\1\s*$", r"\2", text, flags=re.S | re.M)


def html_files(text):
    return [p for p in re.findall(r"(/[^\s`'\"]+\.html)", text) if os.path.exists(p)]


def case_input(case):
    text = open(os.path.join(EVALS, "inputs", f"{case}.md")).read()
    return re.split(r"^# What the user actually", text, flags=re.M)[0]


def main():
    out, seed, pairs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
    random.seed(seed)
    cases, key = [], {}
    for pair in pairs:
        case, paths = pair.split("=")
        runs = dict(zip(["target", "baseline"], paths.split(",")))
        arms = ["target", "baseline"]
        random.shuffle(arms)
        key[case] = {"A": arms[0], "B": arms[1]}
        outputs = []
        for label, arm in zip("AB", arms):
            reply = json.load(open(runs[arm]))["result"]
            outputs.append({
                "label": label,
                "reply": unwrap_markdown_fence(reply),
                "files": [open(p).read() for p in html_files(reply)],
            })
        cases.append({"id": case, "input": case_input(case), "outputs": outputs})
    page = TEMPLATE.replace("__DATA__", json.dumps(cases).replace("</", "<\\/"))
    open(out, "w").write(page)
    json.dump(key, open(out + ".key.json", "w"), indent=1)
    print(f"{out} ({len(cases)} cases)")


TEMPLATE = """<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Blind labelling</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>
<style>
:root{--bg:#fff;--fg:#1d1d1f;--muted:#6e6e73;--line:#d9d9de;--card:#f6f6f8}
@media (prefers-color-scheme:dark){:root{--bg:#161618;--fg:#ececef;--muted:#9a9aa1;--line:#34343a;--card:#202024}}
body{background:var(--bg);color:var(--fg);font:15px/1.55 system-ui,sans-serif;margin:0 auto;max-width:1500px;padding:16px}
h1{font-size:20px}details{margin:8px 0 12px;color:var(--muted)}details pre{white-space:pre-wrap;color:var(--fg)}
.case{border-top:2px solid var(--line);padding-top:12px;margin-top:28px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media (max-width:900px){.pair{grid-template-columns:1fr}}
.out{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 16px;min-width:0}
.out pre{overflow-x:auto}.out table{border-collapse:collapse}.out td,.out th{border:1px solid var(--line);padding:4px 8px}
iframe{width:100%;height:900px;border:1px solid var(--line);border-radius:6px;background:#fff}
.label{position:sticky;bottom:0;background:var(--card);padding:8px 0;border-top:1px solid var(--line);margin-top:12px}
.label textarea{width:100%;box-sizing:border-box;min-height:44px;background:var(--bg);color:var(--fg);border:1px solid var(--line)}
button{font:inherit;padding:8px 14px;margin:16px 0}
</style></head><body>
<h1>Blind labelling</h1>
<p>Pass = you'd send or use it as is, or with trivial tweaks. One sentence on why. A and B are randomised. When done, press <b>Copy labels</b> and paste them into chat.</p>
<div id="cases"></div>
<button id="copy">Copy labels</button> <span id="status"></span>
<script>
const DATA = __DATA__;
mermaid.initialize({startOnLoad:false, theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default'});
const store = (() => { try { return JSON.parse(localStorage.getItem('labels') || '{}'); } catch { return {}; } })();
const save = () => { try { localStorage.setItem('labels', JSON.stringify(store)); } catch {} };
const root = document.getElementById('cases');
for (const c of DATA) {
  const sec = document.createElement('section'); sec.className = 'case';
  sec.innerHTML = `<h2>${c.id}</h2><details><summary>Request, source material and reader</summary><pre></pre></details><div class="pair"></div>`;
  sec.querySelector('pre').textContent = c.input;
  for (const o of c.outputs) {
    const id = `${c.id} ${o.label}`, el = document.createElement('div'); el.className = 'out';
    el.innerHTML = `<h3>Output ${o.label}</h3>` + marked.parse(o.reply);
    for (const f of o.files) { const fr = document.createElement('iframe'); fr.srcdoc = f; el.append(fr); }
    el.querySelectorAll('code.language-mermaid').forEach(code => {
      const div = document.createElement('div'); div.className = 'mermaid'; div.textContent = code.textContent; code.parentElement.replaceWith(div);
    });
    const lab = document.createElement('div'); lab.className = 'label';
    lab.innerHTML = `<label><input type="radio" name="${id}" value="PASS"> Pass</label> <label><input type="radio" name="${id}" value="FAIL"> Fail</label><textarea placeholder="Why"></textarea>`;
    const s = store[id] || {};
    if (s.v) lab.querySelector(`input[value=${s.v}]`).checked = true;
    lab.querySelector('textarea').value = s.why || '';
    lab.addEventListener('input', () => { store[id] = {v: lab.querySelector('input:checked')?.value, why: lab.querySelector('textarea').value}; save(); });
    el.append(lab); sec.querySelector('.pair').append(el);
  }
  root.append(sec);
}
mermaid.run();
document.getElementById('copy').onclick = async () => {
  const lines = DATA.flatMap(c => c.outputs.map(o => { const s = store[`${c.id} ${o.label}`] || {}; return `${c.id} ${o.label}: ${s.v || '?'} | ${s.why || ''}`; }));
  try { await navigator.clipboard.writeText(lines.join('\\n')); document.getElementById('status').textContent = 'Copied.'; }
  catch { document.getElementById('status').textContent = lines.join(' / '); }
};
</script></body></html>"""

if __name__ == "__main__":
    main()
