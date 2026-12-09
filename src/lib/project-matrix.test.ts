import { test } from "node:test";
import assert from "node:assert/strict";
import { completeTask } from "./project-matrix.ts";

test("ticking the top task moves the rest up and opens a blank line at the bottom", () => {
  assert.deepEqual(completeTask(["a", "b", "c", "d", "e", "f"], 0), ["b", "c", "d", "e", "f", ""]);
});

test("ticking a middle task keeps the order of the others", () => {
  assert.deepEqual(completeTask(["a", "b", "c", "", "", ""], 1), ["a", "c", "", "", "", ""]);
});

test("the list keeps its length", () => {
  assert.equal(completeTask(["a", "b", "c", "d", "e", "f"], 5).length, 6);
});

test("a blank or missing line can't be ticked", () => {
  const tasks = ["a", "  ", "", "", "", ""];
  assert.equal(completeTask(tasks, 1), tasks);
  assert.equal(completeTask(tasks, 9), tasks);
  assert.equal(completeTask(tasks, -1), tasks);
});

test("the original list is not changed", () => {
  const tasks = ["a", "b", "", "", "", ""];
  completeTask(tasks, 0);
  assert.deepEqual(tasks, ["a", "b", "", "", "", ""]);
});
