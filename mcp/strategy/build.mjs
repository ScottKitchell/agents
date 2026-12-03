// Builds the server into dist/ and the map app into one self-contained HTML file.
import { build } from "esbuild";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";

await build({
  entryPoints: ["src/server.ts"],
  outfile: "dist/server.js",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  target: "node20",
});
chmodSync("dist/server.js", 0o755);

const app = await build({
  entryPoints: ["app/map.ts"],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  write: false,
});
const js = app.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = readFileSync("app/map.html", "utf8").replace("/*APP*/", () => js);
writeFileSync("dist/map.html", html);
console.log(`built dist/server.js and dist/map.html (${Math.round(html.length / 1024)} KB)`);
