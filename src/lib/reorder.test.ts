import { test } from "node:test";
import assert from "node:assert/strict";
import { moveItem } from "./reorder.ts";

test("moving the last goal to the top shifts the rest down", () => {
  assert.deepEqual(moveItem(["a", "b", "c", "patio"], 3, 0), ["patio", "a", "b", "c"]);
});

test("moving down works too", () => {
  assert.deepEqual(moveItem(["a", "b", "c"], 0, 2), ["b", "c", "a"]);
});

test("a move to the same place or out of range changes nothing", () => {
  const list = ["a", "b"];
  assert.equal(moveItem(list, 1, 1), list);
  assert.equal(moveItem(list, 0, 5), list);
  assert.equal(moveItem(list, -1, 0), list);
  assert.deepEqual(list, ["a", "b"]);
});
