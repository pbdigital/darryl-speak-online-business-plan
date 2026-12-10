"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { GripVertical, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { moveItem } from "@/lib/reorder";
import type { GoalItem, GoalList } from "@/types/business-plan";

interface GoalTableProps {
  goals: GoalItem[];
  category: GoalList;
  onUpdate: (
    index: number,
    field: "name" | "amount",
    value: string | number | null
  ) => void;
  /** Adds a blank goal line; hidden when not given */
  onAdd?: () => void;
  onRemove?: (index: number) => void;
  /** Moves a goal to another place in the list. Turns on the drag handles when given. */
  onMove?: (from: number, to: number) => void;
  /** False once the agent has added as many lines as allowed */
  canAdd?: boolean;
  title: string;
  description?: string;
  className?: string;
}

let lastRowId = 0;
const newRowId = () => ++lastRowId;

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export function GoalTable({
  goals,
  onUpdate,
  onAdd,
  onRemove,
  onMove,
  canAdd = true,
  title,
  description,
  className,
}: GoalTableProps) {
  const handleNameChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    onUpdate(index, "name", e.target.value);
  };

  const handleAmountChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    if (value === "") {
      onUpdate(index, "amount", null);
      return;
    }
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleaned);
    if (!isNaN(parsed)) {
      onUpdate(index, "amount", parsed);
    }
  };

  // Stable ids for the rows, so a moved row keeps its inputs and can slide.
  // The ref mirrors the state for the pointer handlers, which can run before a re-render.
  const [rowIds, setRowIds] = useState(() => goals.map(() => newRowId()));
  const ids = useRef(rowIds);
  if (rowIds.length !== goals.length) {
    const fitted = rowIds.slice(0, goals.length);
    while (fitted.length < goals.length) fitted.push(newRowId());
    setRowIds(fitted);
  }
  const setIds = (next: number[]) => {
    ids.current = next;
    setRowIds(next);
  };
  const rowEls = useRef(new Map<number, HTMLTableRowElement>());
  const before = useRef<Map<number, number> | null>(null);
  const drag = useRef<{ id: number; grabY: number } | null>(null);
  const [dragging, setDragging] = useState<{ id: number; offset: number } | null>(null);
  const [settling, setSettling] = useState(false);
  const [announce, setAnnounce] = useState("");
  const canMove = !!onMove && goals.length > 1;

  const move = (from: number, to: number) => {
    if (!onMove || to < 0 || to >= goals.length || from === to) return false;
    // Note where every row is, so the others can slide into their new places.
    before.current = new Map(
      ids.current.map((id) => [id, rowEls.current.get(id)?.getBoundingClientRect().top ?? 0])
    );
    setIds(moveItem(ids.current, from, to));
    onMove(from, to);
    setAnnounce(`${goals[from]?.name || "Goal"} moved to number ${to + 1} of ${goals.length}`);
    return true;
  };

  const removeAt = (index: number) => {
    if (!onRemove) return;
    setIds(ids.current.filter((_, i) => i !== index));
    onRemove(index);
  };

  // Slide the rows that moved from their old place to the new one.
  useLayoutEffect(() => {
    ids.current = rowIds;
    const old = before.current;
    before.current = null;
    if (!old) return;
    const moving = drag.current?.id;
    rowEls.current.forEach((row, id) => {
      if (id === moving) return;
      const from = old.get(id);
      if (from === undefined) return;
      const dy = from - row.getBoundingClientRect().top;
      if (!dy) return;
      row.style.transition = "none";
      row.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(() => {
        row.style.transition = "transform 200ms cubic-bezier(0.2, 0, 0, 1)";
        row.style.transform = "";
      });
    });
  }, [goals, rowIds]);

  const onHandleDown = (index: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (!canMove || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const id = ids.current[index];
    drag.current = { id, grabY: e.clientY };
    setSettling(false);
    setDragging({ id, offset: 0 });
  };

  const onHandleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const row = rowEls.current.get(d.id);
    const start = ids.current.indexOf(d.id);
    if (!row || start < 0) return;
    // Work out where the row's middle now sits. A quick drag can pass several rows at once.
    const centre = row.offsetTop + (e.clientY - d.grabY) + row.offsetHeight / 2;
    let target = start;
    let shift = 0;
    while (target > 0) {
      const prev = rowEls.current.get(ids.current[target - 1]);
      if (!prev || centre >= prev.offsetTop + prev.offsetHeight / 2) break;
      shift -= prev.offsetHeight;
      target--;
    }
    const movedUp = target !== start;
    while (!movedUp && target < ids.current.length - 1) {
      const next = rowEls.current.get(ids.current[target + 1]);
      if (!next || centre <= next.offsetTop + next.offsetHeight / 2) break;
      shift += next.offsetHeight;
      target++;
    }
    if (target !== start && move(start, target)) d.grabY += shift;
    setDragging({ id: d.id, offset: e.clientY - d.grabY });
  };

  const onHandleUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    // Ease the row down into its slot.
    setSettling(true);
    setDragging({ id: d.id, offset: 0 });
    setTimeout(() => {
      setDragging(null);
      setSettling(false);
    }, 180);
  };

  const onHandleKey = (index: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      move(index, e.key === "ArrowUp" ? index - 1 : index + 1);
    }
  };

  const subtotal = goals.reduce(
    (sum, goal) => sum + (goal.amount || 0),
    0
  );

  return (
    <div className={cn("", className)}>
      <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-[#1a2744]">
        {title}
      </h3>
      {description && (
        <p className="mb-3 text-sm text-slate-600">{description}</p>
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <div className="overflow-hidden rounded-2xl border-2 border-slate-100">
        <table className="w-full">
          <thead>
            <tr className="bg-[#1a2744] text-white">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider">
                Goal
              </th>
              <th className="w-32 px-4 py-3 text-right text-xs font-bold uppercase tracking-wider">
                Money Needed
              </th>
            </tr>
          </thead>
          <tbody>
            {goals.map((goal, index) => {
              const id = rowIds[index] ?? -index - 1;
              const isDragging = dragging?.id === id;
              return (
              <tr
                key={id}
                ref={(el) => {
                  if (el) rowEls.current.set(id, el);
                  else rowEls.current.delete(id);
                }}
                style={
                  isDragging
                    ? {
                        transform: `translateY(${dragging.offset}px) scale(1.01)`,
                        transition: settling ? "transform 180ms ease-out" : "none",
                      }
                    : undefined
                }
                className={cn(
                  "relative border-b border-slate-100 transition-colors",
                  index % 2 === 0 ? "bg-white" : "bg-slate-50/50",
                  isDragging && "z-10 bg-white shadow-lg shadow-slate-900/10 ring-1 ring-slate-200"
                )}
              >
                <td className={cn("py-2 pr-4", canMove ? "pl-1" : "pl-4")}>
                  <div className="flex items-center gap-1">
                    {canMove && (
                      <button
                        type="button"
                        onPointerDown={(e) => onHandleDown(index, e)}
                        onPointerMove={onHandleMove}
                        onPointerUp={onHandleUp}
                        onPointerCancel={onHandleUp}
                        onKeyDown={(e) => onHandleKey(index, e)}
                        aria-label={`Move ${goal.name || `goal ${index + 1}`}. Drag, or use the up and down arrow keys`}
                        title="Drag to reorder"
                        className={cn(
                          "flex h-8 w-6 shrink-0 touch-none items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500 focus-visible:text-slate-600 focus-visible:outline-2 focus-visible:outline-[#1a2744]",
                          isDragging ? "cursor-grabbing text-slate-600" : "cursor-grab"
                        )}
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>
                    )}
                    {goal.custom && onRemove && (
                      <button
                        type="button"
                        onClick={() => removeAt(index)}
                        aria-label={`Remove ${goal.name || "this goal"}`}
                        title="Remove"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <input
                      type="text"
                      className="w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium text-slate-800 outline-none transition-all hover:border-slate-200 focus:border-[#1a2744] focus:bg-white"
                      placeholder={`Goal ${index + 1}`}
                      value={goal.name}
                      onChange={(e) => handleNameChange(index, e)}
                    />
                  </div>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end">
                    <span className="mr-1 text-slate-400">$</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      className="w-20 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-right text-sm font-medium text-slate-800 outline-none transition-all hover:border-slate-200 focus:border-[#1a2744] focus:bg-white"
                      placeholder="0"
                      value={goal.amount !== null ? goal.amount : ""}
                      onChange={(e) => handleAmountChange(index, e)}
                    />
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
          {onAdd && canAdd && (
            <tbody>
              <tr className="border-b border-slate-100">
                <td colSpan={2} className="px-4 py-2">
                  <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-[#1a2744] hover:bg-slate-100"
                  >
                    <Plus className="h-4 w-4" />
                    Add another goal
                  </button>
                </td>
              </tr>
            </tbody>
          )}
          <tfoot>
            <tr className="bg-[#e8f4f8]">
              <td className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                Subtotal
              </td>
              <td className="px-4 py-3 text-right text-sm font-bold text-[#1a2744]">
                {formatCurrency(subtotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
