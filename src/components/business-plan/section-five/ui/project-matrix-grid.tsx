"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface TaskCellProps {
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  className?: string;
}

/**
 * One task. It wraps and grows taller to show the whole line, instead of
 * cutting long tasks off. Enter doesn't add a new line, since a task is one line.
 */
function TaskCell({ value, onChange, onFocus, onBlur, className }: TaskCellProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\r?\n/g, " "))}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.preventDefault();
      }}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder="Enter task..."
      className={cn(
        "block w-full resize-none overflow-hidden break-words bg-transparent p-3 text-sm leading-snug text-slate-700 outline-none transition-colors placeholder:text-slate-300",
        className
      )}
    />
  );
}

interface ProjectMatrixGridProps {
  projectNames: string[];
  tasks: string[][];
  onProjectNameChange: (index: number, value: string) => void;
  onTaskChange: (projectIndex: number, taskIndex: number, value: string) => void;
  /** Ticks a task off. Turns on the tick buttons when given. */
  onTickOff?: (projectIndex: number, taskIndex: number) => void;
  /** Puts a project's tasks back as they were before the last tick-off. */
  onUndoTickOff?: (projectIndex: number, tasksBefore: string[]) => void;
  className?: string;
}

interface TickedTask {
  projectIndex: number;
  text: string;
  before: string[];
}

/** How long the Undo bar stays after a task is ticked off. */
const UNDO_MS = 8000;

export function ProjectMatrixGrid({
  projectNames,
  tasks,
  onProjectNameChange,
  onTaskChange,
  onTickOff,
  onUndoTickOff,
  className,
}: ProjectMatrixGridProps) {
  const [focusedCell, setFocusedCell] = useState<string | null>(null);
  const [ticked, setTicked] = useState<TickedTask | null>(null);

  useEffect(() => {
    if (!ticked) return;
    const timer = setTimeout(() => setTicked(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [ticked]);

  const tickOff = (projectIndex: number, taskIndex: number) => {
    if (!onTickOff) return;
    const before = [...(tasks[projectIndex] ?? [])];
    if (!before[taskIndex]?.trim()) return;
    onTickOff(projectIndex, taskIndex);
    setTicked({ projectIndex, text: before[taskIndex].trim(), before });
  };

  const undo = () => {
    if (!ticked || !onUndoTickOff) return;
    onUndoTickOff(ticked.projectIndex, ticked.before);
    setTicked(null);
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Desktop view - horizontal scroll for table */}
      <div className="overflow-x-auto rounded-2xl border-2 border-slate-100 bg-white">
        <table className="w-full min-w-[700px] border-collapse">
          {/* Project Names Header Row */}
          <thead>
            <tr className="bg-[#1a2744]">
              <th className="w-12 border-b border-r border-slate-600 p-3 text-center text-xs font-bold uppercase tracking-wider text-white">
                Task
              </th>
              {projectNames.map((name, index) => (
                <th
                  key={`header-${index}`}
                  className="border-b border-r border-slate-600 p-0 last:border-r-0"
                >
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => onProjectNameChange(index, e.target.value)}
                    onFocus={() => setFocusedCell(`header-${index}`)}
                    onBlur={() => setFocusedCell(null)}
                    placeholder={`Project ${index + 1}`}
                    className={cn(
                      "w-full bg-transparent p-3 text-center text-sm font-bold text-white outline-none transition-all placeholder:font-normal placeholder:text-slate-400",
                      focusedCell === `header-${index}` && "bg-white/10",
                      name.trim() && "text-white"
                    )}
                  />
                </th>
              ))}
            </tr>
          </thead>

          {/* Task Rows */}
          <tbody>
            {Array.from({ length: 6 }, (_, taskIndex) => (
              <tr
                key={`row-${taskIndex}`}
                className={taskIndex % 2 === 0 ? "bg-white" : "bg-[#e8f4f8]/30"}
              >
                <td className="border-b border-r border-slate-200 p-3 text-center align-top text-xs font-medium text-slate-400">
                  {taskIndex + 1}
                </td>
                {projectNames.map((_, projectIndex) => {
                  const cellId = `cell-${projectIndex}-${taskIndex}`;
                  const taskValue = tasks[projectIndex]?.[taskIndex] || "";
                  return (
                    <td
                      key={cellId}
                      className="group relative border-b border-r border-slate-200 p-0 align-top last:border-r-0"
                    >
                      <TaskCell
                        value={taskValue}
                        onChange={(value) => onTaskChange(projectIndex, taskIndex, value)}
                        onFocus={() => setFocusedCell(cellId)}
                        onBlur={() => setFocusedCell(null)}
                        className={cn(
                          focusedCell === cellId && "bg-[#e8f4f8]/50",
                          taskValue.trim() && "border-l-2 border-l-slate-400",
                          onTickOff && taskValue.trim() && "pr-9"
                        )}
                      />
                      {onTickOff && taskValue.trim() && (
                        <button
                          type="button"
                          onClick={() => tickOff(projectIndex, taskIndex)}
                          aria-label={`Mark "${taskValue.trim()}" done`}
                          title="Done. Tick it off and move the rest up"
                          className="absolute right-1.5 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-400 opacity-0 transition-opacity hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ticked && (
        <div
          role="status"
          className="mx-auto mt-3 flex w-fit max-w-full items-center gap-3 rounded-full bg-[#1a2744] px-4 py-2 text-sm text-white shadow-lg"
        >
          <Check className="h-4 w-4 shrink-0 text-emerald-300" />
          <span className="truncate">Done: {ticked.text}</span>
          <button
            type="button"
            onClick={undo}
            className="shrink-0 rounded-full px-2 py-0.5 font-semibold text-emerald-200 hover:bg-white/10"
          >
            Undo
          </button>
        </div>
      )}

      {/* Helper text */}
      <p className="mt-3 text-center text-xs text-slate-400">
        Tip: Work across the top row first, completing one task from each project daily.
        {onTickOff && " Tick a task when it's done and the rest move up."}
      </p>
    </div>
  );
}
