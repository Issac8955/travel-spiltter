"use client";

import React, { useState } from "react";
import { Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/settlement";
import { IExpense, IMember, SupportedCurrency } from "@/types";

interface ExpenseListViewProps {
  expenses: IExpense[];
  members: IMember[];
  baseCurrency: SupportedCurrency;
  onDeleteExpense: (expenseId: string) => void;
}

export function ExpenseListView({
  expenses,
  members,
  baseCurrency,
  onDeleteExpense,
}: ExpenseListViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getMember = (id: string) => {
    return members.find((m: any) => (m._id || m.id) === id) || { name: "旅伴", avatar: "👤" };
  };

  // 按 expenseDate 進行降冪分組
  const groupedExpenses = expenses.reduce((groups: Record<string, IExpense[]>, exp) => {
    const date = exp.expenseDate;
    if (!groups[date]) groups[date] = [];
    groups[date].push(exp);
    return groups;
  }, {});

  const dates = Object.keys(groupedExpenses).sort((a, b) => b.localeCompare(a));

  if (expenses.length === 0) {
    return (
      <Card className="text-center py-12 text-muted text-xs">
        尚未有任何支出紀錄，點擊下方「+」開始記帳！
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {dates.map((date) => (
        <div key={date} className="space-y-2">
          {/* 日期分組標籤 */}
          <div className="text-xs font-semibold text-muted px-1 flex items-center justify-between">
            <span>{date}</span>
            <span className="text-[10px] font-normal">
              {groupedExpenses[date].length} 筆紀錄
            </span>
          </div>

          {/* 該日支出列表 */}
          <div className="space-y-2">
            {groupedExpenses[date].map((exp: any) => {
              const isSettlement = exp.type === "SETTLEMENT";
              const payer = getMember(exp.payerId);
              const isExpanded = expandedId === exp._id;

              return (
                <Card
                  key={exp._id}
                  onClick={() => setExpandedId(isExpanded ? null : exp._id)}
                  className="cursor-pointer transition-all active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-lg">
                        {isSettlement ? "🤝" : payer.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-foreground">
                            {exp.title}
                          </span>
                          {isSettlement && (
                            <span className="px-1.5 py-0.2 text-[9px] bg-muted/20 text-muted rounded-full">
                              還款結清
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted mt-0.5">
                          {payer.name} 支付 • {exp.participants.length} 人分攤
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-sm text-foreground">
                        {formatMoney(exp.amount.amountMinor, exp.amount.currency)}
                      </div>
                      {exp.amount.currency !== baseCurrency && (
                        <div className="text-[10px] text-muted">
                          ≈ {formatMoney(exp.baseAmount.amountMinor, baseCurrency)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 展開詳情 */}
                  {isExpanded && (
                    <div
                      className="mt-3 pt-3 border-t border-border/50 space-y-2 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="text-muted font-semibold">分攤明細：</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {exp.participants.map((p: any, idx: number) => {
                          const m = getMember(p.memberId);
                          return (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-1.5 rounded-btn bg-background/60"
                            >
                              <span className="text-foreground flex items-center gap-1">
                                <span>{m.avatar}</span>
                                <span>{m.name}</span>
                              </span>
                              <span className="font-mono text-muted">
                                {formatMoney(p.amount.amountMinor, p.amount.currency)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => {
                            if (confirm(`確定刪除「${exp.title}」？`)) {
                              onDeleteExpense(exp._id);
                            }
                          }}
                          className="flex items-center gap-1 text-expense hover:bg-expense/10 px-2.5 py-1 rounded-btn text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> 刪除紀錄
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}