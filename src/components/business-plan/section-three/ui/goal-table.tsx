"use client";

import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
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
  /** False once the agent has added as many lines as allowed */
  canAdd?: boolean;
  title: string;
  description?: string;
  className?: string;
}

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
            {goals.map((goal, index) => (
              <tr
                key={index}
                className={cn(
                  "border-b border-slate-100 transition-colors",
                  index % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                )}
              >
                <td className="px-4 py-2">
                  <div className="flex items-center gap-1">
                    {goal.custom && onRemove && (
                      <button
                        type="button"
                        onClick={() => onRemove(index)}
                        aria-label={`Remove ${goal.name || "this goal"}`}
                        title="Remove"
                        className="-ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
            ))}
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
