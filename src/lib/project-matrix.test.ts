import { test } from "node:test";
import assert from "node:assert/strict";
import { completeTask, projectHasTasks, putBackTask } from "./project-matrix.ts";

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

test("a project whose tasks are all ticked off still counts as having tasks", () => {
  const matrix = { projectNames: ["Listings", ""], tasks: [["", "", ""], ["x"]], completedTasks: [["Call expireds"], []] };
  assert.equal(projectHasTasks(matrix, 0), true);
});

test("a project needs a name, and older plans without a done list still work", () => {
  assert.equal(projectHasTasks({ projectNames: ["", "B"], tasks: [["a"], [""]] }, 0), false);
  assert.equal(projectHasTasks({ projectNames: ["A"], tasks: [["a"]] }, 0), true);
  assert.equal(projectHasTasks({ projectNames: ["A"], tasks: [[" "]] }, 0), false);
});

test("putting a done task back puts it at the top and uses up the last blank line", () => {
  const result = putBackTask(["b", "c", "", "", "", ""], ["a", "z"], 0);
  assert.deepEqual(result, { tasks: ["a", "b", "c", "", "", ""], done: ["z"] });
});

test("a done task can't go back when every line is full", () => {
  assert.equal(putBackTask(["a", "b", "c", "d", "e", "f"], ["x"], 0), null);
  assert.equal(putBackTask(["", ""], ["x"], 3), null);
});

test("ticking off then putting back gives the same list", () => {
  const tasks = ["a", "b", "c", "", "", ""];
  const after = completeTask(tasks, 0);
  assert.deepEqual(putBackTask(after, ["a"], 0)?.tasks, tasks);
});
