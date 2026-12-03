// Smoke test over stdio: the built server lists its tools, serves the map app, and reports invalid writes as tool errors.
import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("the server speaks MCP", async () => {
  const dir = mkdtempSync(join(tmpdir(), "strategy-"));
  const path = join(dir, "onboarding.yaml");
  copyFileSync(new URL("../example/onboarding.yaml", import.meta.url), path);

  const client = new Client({ name: "test", version: "0" });
  await client.connect(new StdioClientTransport({ command: "node", args: [new URL("../dist/server.js", import.meta.url).pathname] }));
  try {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), [
      "add_evidence", "add_log", "check_health", "create_strategy", "get_strategy", "record_decision",
      "render_overview", "save_item", "save_solution", "save_state", "search_playbooks", "show_map",
    ]);
    const map = tools.find((t) => t.name === "show_map")!;
    assert.equal((map._meta as any)?.ui?.resourceUri, "ui://strategy/map.html");

    const resource = await client.readResource({ uri: "ui://strategy/map.html" });
    assert.match((resource.contents[0] as any).text, /<svg|Strategy map/);

    const shown: any = await client.callTool({ name: "show_map", arguments: { path } });
    assert.match(shown.content[0].text, /Guided import wizard/);
    assert.equal(shown.structuredContent.record.title, "Faster onboarding");

    const refused: any = await client.callTool({ name: "save_solution", arguments: { path, id: "SOL-5", stage: "considered" } });
    assert.equal(refused.isError, true);
    assert.match(refused.content[0].text, /Nothing was written/);

    const saved: any = await client.callTool({
      name: "save_item",
      arguments: { path, item: { type: "assumption", name: "Users read errors", summary: "People fix errors the wizard shows them." } },
    });
    assert.match(saved.content[0].text, /Saved ASM-3/);
  } finally {
    await client.close();
  }
});
