/**
 * Project Matrix helpers. Darryl's method: work the first task of every
 * project each day. When a task is done it comes off the list, the tasks
 * under it move up, and a blank line opens at the bottom for the next one.
 */

/** The project's tasks with the done one removed and a blank line added at the end. */
export function completeTask(tasks: string[], index: number): string[] {
  if (index < 0 || index >= tasks.length || !tasks[index]?.trim()) return tasks;
  return [...tasks.slice(0, index), ...tasks.slice(index + 1), ""];
}

/** True when a project has a name and at least one task, open or ticked off. */
export function projectHasTasks(
  matrix: { projectNames: string[]; tasks: string[][]; completedTasks?: string[][] },
  index: number
): boolean {
  if (!matrix.projectNames[index]?.trim()) return false;
  const open = matrix.tasks[index] ?? [];
  const done = matrix.completedTasks?.[index] ?? [];
  return open.some((t) => t.trim()) || done.some((t) => t.trim());
}

/**
 * Puts a ticked-off task back at the top of its project, for a tick made by
 * mistake. It takes the place of the project's last blank line, so the list
 * keeps its length. Returns null when every line is full.
 */
export function putBackTask(
  tasks: string[],
  done: string[],
  doneIndex: number
): { tasks: string[]; done: string[] } | null {
  const text = done[doneIndex]?.trim();
  if (!text) return null;
  let blank = -1;
  for (let i = tasks.length - 1; i >= 0; i--) {
    if (!tasks[i]?.trim()) {
      blank = i;
      break;
    }
  }
  if (blank === -1) return null;
  const open = [...tasks.slice(0, blank), ...tasks.slice(blank + 1)];
  return {
    tasks: [text, ...open],
    done: [...done.slice(0, doneIndex), ...done.slice(doneIndex + 1)],
  };
}
