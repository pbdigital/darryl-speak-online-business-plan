"use client";

import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExpenseItem } from "@/types/business-plan";

interface ExpenseTableProps {
  expenses: ExpenseItem[];
  onUpdate: (index: number, amount: number | null) => void;
  /** Adds a blank line the agent names themselves; hidden when not given */
  onAdd?: () => void;
  onRename?: (index: number, name: string) => void;
  onRemove?: (index: number) => void;
  /** False once the agent has added as many lines as allowed */
  canAdd?: boolean;
  totalLabel?: string;
  total: number;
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

export function ExpenseTable({
  expenses,
  onUpdate,
  onAdd,
  onRename,
  onRemove,
  canAdd = true,
  totalLabel = "Monthly Total",
  total,
  className,
}: ExpenseTableProps) {
  const handleChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    if (value === "") {
      onUpdate(index, null);
      return;
    }
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleaned);
    if (!isNaN(parsed)) {
      onUpdate(index, parsed);
    }
  };

  return (
    <div className={cn("", className)}>
      <div className="overflow-hidden rounded-2xl border-2 border-slate-100">
        <table className="w-full">
          <thead>
            <tr className="bg-[#1a2744] text-white">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider">
                Expense
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider">
                Monthly Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense, index) => (
              <tr
                key={index}
                className={cn(
                  "border-b border-slate-100 transition-colors",
                  index % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                )}
              >
                <td className="px-4 py-3 text-sm font-medium text-slate-700">
                  {expense.custom ? (
                    <div className="flex items-center gap-1">
                      {onRemove && (
                        <button
                          type="button"
                          onClick={() => onRemove(index)}
                          aria-label={`Remove ${expense.name || "this expense"}`}
                          title="Remove"
                          className="-ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <input
                        type="text"
                        aria-label="Expense name"
                        className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-medium text-slate-800 outline-none transition-all focus:border-[#1a2744]"
                        placeholder="Name this expense"
                        maxLength={60}
                        value={expense.name}
                        onChange={(e) => onRename?.(index, e.target.value)}
                      />
                    </div>
                  ) : (
                    expense.name
                  )}
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end">
                    <span className="mr-1 text-slate-400">$</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      className="w-24 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-right text-sm font-medium text-slate-800 outline-none transition-all hover:border-slate-200 focus:border-[#1a2744] focus:bg-white"
                      placeholder="0"
                      value={expense.amount !== null ? expense.amount : ""}
                      onChange={(e) => handleChange(index, e)}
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
                    Add your own expense
                  </button>
                </td>
              </tr>
            </tbody>
          )}
          <tfoot>
            <tr className="bg-[#e8f4f8]">
              <td className="px-4 py-4 text-sm font-bold uppercase tracking-wide text-[#1a2744]">
                {totalLabel}
              </td>
              <td className="px-4 py-4 text-right text-lg font-bold text-[#1a2744]">
                {formatCurrency(total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
