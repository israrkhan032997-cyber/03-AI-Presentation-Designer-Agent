import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const result = await build({
  entryPoints: ["src/matching.ts"],
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const { localOptions, brief, near, relevance } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
function s(title, body = "") {
  return { title, lines: [body], layout: "Cover" };
}
test("Application-specific visual over generic AI or irrelevant scenery", () => {
  assert.match(localOptions(s("AI in Healthcare"))[0].url, /hospital/);
  assert.match(localOptions(s("Robotic surgery"))[0].url, /surgery/);
  assert.match(localOptions(s("Smart parking"))[0].url, /parking/);
  assert.match(localOptions(s("Solar power"))[0].url, /solar/);
  assert.equal(localOptions(s("Unspecified topic")).length, 0);
});
test("Context and alternate searches come from slide points", () => {
  const info = brief(s("AI", "Surgeons use image guided tools"));
  assert.ok(info.queries.length >= 2);
  assert.match(info.queries[0], /surgeons/);
  assert.equal(relevance("Forest waterfall", "solar panels"), 0);
  assert.ok(relevance("Solar panels at school", "solar panel") > 0.8);
});
test("Perceptual hashes catch near duplicates", () => {
  assert.ok(near("0".repeat(64), "1".repeat(4) + "0".repeat(60)));
  assert.ok(!near("0".repeat(64), "1".repeat(64)));
});
