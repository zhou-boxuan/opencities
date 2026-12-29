import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { depthOf } from "../../packages/opencities/src/engine/spot.ts";
import { fixPrompt, formLink, KINDS } from "../src/lib/report.ts";

const report = { place: "Boston, Massachusetts", link: "https://opencities.dev/boston?at=1,2,3,0&mark=1,2,3.0", kind: "road", spot: { at: [42.356, -71.066], y: 30 }, id: "w123", name: "A & B <Hall>" };
const form = readFileSync(new URL("../../.github/ISSUE_TEMPLATE/fix.yml", import.meta.url), "utf8");

test("a report's link fills in fields that the form really has", () => {
  const q = new URL(formLink(report)).searchParams;
  assert.equal(q.get("template"), "fix.yml");
  assert.equal(q.get("link"), report.link);
  assert.match(q.get("thing"), /A & B <Hall> · map id w123 · 42\.356000, -71\.066000, 30\.0 m/);
  for (const [key] of q) if (key !== "template" && key !== "title") assert.ok(form.includes(`id: ${key}\n`), key);
  const kinds = form.match(/options: \[(.*)\]/)[1].split(", ");
  assert.deepEqual(Object.values(KINDS), kinds);
});
test("the prompt names the place, the thing and the link", () => {
  for (const said of [report.place, "w123", report.link, "docs/fixing.md"]) assert.ok(fixPrompt(report).includes(said), said);
});
test("a depth survives being split over three bytes", () => {
  for (const d of [0, 0.5, 0.987654, 1]) { const n = Math.round(d * 16777215); assert.ok(Math.abs(depthOf([n >> 16, (n >> 8) & 255, n & 255]) - d) < 1e-7); }
});
