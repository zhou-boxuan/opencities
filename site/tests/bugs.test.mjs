import assert from "node:assert/strict";
import test from "node:test";
import { bugFrom, readBugs, spotIn } from "../src/lib/bugs.ts";

const body = (link, place = "Boston, Massachusetts", kind = "Road or bridge") => `### Which city or park?\r\n\r\n${place}\r\n\r\n### Link to the spot\r\n\r\n${link}\r\n\r\n### What is it about?\r\n\r\n${kind}\r\n\r\n### What is wrong?\r\n\r\n<b>words</b>`;
const issue = (number, text, more) => ({ number, body: text, html_url: `https://github.com/a/b/issues/${number}`, created_at: "2026-12-28T10:00:00Z", updated_at: "", user: { login: "sam", type: "User" }, ...more });
const LINK = "https://opencities.dev/boston?at=42.355432,-71.065432,12.3,1.00&mark=42.356000,-71.066000,30.0";

test("a report gives its place, kind and spot, and never the words in it", () => {
  const bug = bugFrom(issue(7, body(LINK), { assignee: { login: "kim" } }));
  assert.deepEqual(bug, { number: 7, url: "https://github.com/a/b/issues/7", by: "sam", since: "2026-12-28T10:00:00Z", fixer: "kim", kind: "road", said: "Boston, Massachusetts", see: LINK.replace("https://opencities.dev", "") });
  assert.ok(!JSON.stringify(bug).includes("words"));
});
test("a link to a spot is rebuilt from its numbers", () => {
  assert.equal(spotIn(`${LINK}&room=0k3n8s2d9f4g7h1j&pass=0123456789abcdef`), LINK.replace("https://opencities.dev", ""));
  assert.equal(spotIn("https://opencities.dev/boston?at=1,2,3,0&room=0k3n8s2d9f4g7h1j&pass=0123456789abcdef"), "/boston?at=1,2,3,0");
  for (const bad of [undefined, "", "javascript:alert(1)", "https://evil.example//evil.example?at=1,2,3,0", "https://opencities.dev/boston", "https://opencities.dev/boston?at=1,2"]) assert.equal(spotIn(bad), null, bad);
});
test("a report without the form still counts, and hostile text is left out", () => {
  assert.deepEqual([bugFrom(issue(1, null)).said, bugFrom(issue(1, null)).see], [null, null]);
  const bug = bugFrom(issue(2, body("x", "<script>", "Nonsense")));
  assert.deepEqual([bug.said, bug.kind, bug.see], [null, null, null]);
  assert.equal(bugFrom(issue(3, body(LINK, "Lyon, France"))).said, "Lyon");
});
test("every page is read, pull requests are left out, and free ones come first", async () => {
  const all = [...Array.from({ length: 100 }, (_, i) => issue(i + 1, null)), issue(101, null, { assignee: { login: "kim" } }), issue(102, null, { pull_request: {} })];
  const bugs = await readBugs(async (path) => { assert.match(path, /state=open&labels=map-bug/); const page = +path.match(/&page=(\d+)/)[1]; return all.slice((page - 1) * 100, page * 100); });
  assert.equal(bugs.length, 101);
  assert.deepEqual([bugs[0].number, bugs.at(-1).number], [100, 101]);
});
