import assert from "node:assert/strict";
import test from "node:test";
import { inviteLink, invitedTo, markLink } from "../src/lib/invite.ts";

test("an invitation leads to the same spot, height and direction", () => {
  const link = inviteLink("https://opencities.dev/boston", { at: [42.3554321, -71.0654321], y: 123.44, facing: -1.234 }, null);
  assert.equal(link, "https://opencities.dev/boston?at=42.355432,-71.065432,123.4,-1.23");
  assert.deepEqual(invitedTo(new URL(link).search), { at: [42.355432, -71.065432], y: 123.4, facing: -1.23 });
});

test("an invitation from a private room carries its code", () => {
  const link = inviteLink("https://opencities.dev/boston", { at: [42, -71], y: 5, facing: 7 }, { id: "0k3n8s2d9f4g7h1j", pass: "0123456789abcdef" });
  const to = invitedTo(new URL(link).search);
  assert.equal(to.room, "0k3n8s2d9f4g7h1j");
  assert.equal(to.pass, "0123456789abcdef");
  // A room without its invitation opens nothing, so it is left out.
  assert.equal(invitedTo("?at=1,2,3,0&room=0k3n8s2d9f4g7h1j").room, undefined);
  // The direction is kept within one turn.
  assert.ok(Math.abs(to.facing) <= Math.PI);
});

test("anything else is no invitation", () => {
  for (const bad of ["", "?at=1,2,3", "?at=1,2,3,x", "?at=91,2,3,0", "?at=1,181,3,0", "?at=1,2,99999,0", "?at=1,2,3,9", "?at=1e3,2,3,0", "?building=w1"]) assert.equal(invitedTo(bad), null, bad);
  // A code of the wrong shape is left out, and the spot still works.
  assert.equal(invitedTo("?at=1,2,3,0&room=<script>&pass=0123456789abcdef").room, undefined);
});

test("a report's link leads to where someone stood and marks what they tapped", () => {
  const link = markLink("https://opencities.dev/boston", { at: [42.3554321, -71.0654321], y: 12.3, facing: 1 }, { at: [42.3560001, -71.0660001], y: 30.04 }), to = invitedTo(new URL(link).search);
  assert.equal(link, "https://opencities.dev/boston?at=42.355432,-71.065432,12.3,1.00&mark=42.356000,-71.066000,30.0");
  assert.deepEqual(to.mark, { at: [42.356, -71.066], y: 30 });
  // A broken marker is left out, and the spot still works.
  for (const bad of ["1,2", "1,2,x", "91,2,3", "1,181,3", "1,2,99999", "<b>,2,3"]) assert.equal(invitedTo(`?at=1,2,3,0&mark=${encodeURIComponent(bad)}`).mark, undefined, bad);
});
