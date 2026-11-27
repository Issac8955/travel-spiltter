"use client";

import React, { useState } from "react";
import { ResponsiveContainer, BarChart, Bar, Cell, Tooltip } from "recharts";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/settlement";
import { SupportedCurrency } from "@/types";

interface DailyStatItem {
  date: string; // "YYYY-MM-DD"
  amountMinor: number;
}

interface SpendingChartCardProps {
  stats: DailyStatItem[];
  currency: SupportedCurrency;
  isMyExpense: boolean;
  onToggleExpenseType: (isMy: boolean) => void;
}

export function SpendingChartCard({
  stats,
  currency,
  isMyExpense,
  onToggleExpenseType,
}: SpendingChartCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(
    stats.length > 0 ? stats.length - 1 : 0
  );

  const formatDateLabel = (dateStr: string) => {
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        return `${parseInt(parts[1], 10)}月${parseInt(parts[2], 10)}日`;
      }
    } catch (e) {}
    return dateStr;
  };

  const formatDayNumber = (dateStr: string) => {
    const parts = dateStr.split("-");
    return parts[2] ? parseInt(parts[2], 10).toString() : dateStr;
  };

  // 無開銷資料時顯示親和空狀態，不再顯示假柱狀圖
  if (stats.length === 0) {
    return (
      <Card className="flex flex-col py-6 items-center justify-center text-center">
        <div className="flex items-center justify-between w-full mb-3">
          <button
            onClick={() => onToggleExpenseType(!isMyExpense)}
            className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground transition-colors"
          >
            <span>{isMyExpense ? "我的每日花費" : "群組每日花費"}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="text-2xl mb-1">📊</div>
        <div className="text-xs text-muted">尚未有開銷記錄，新增支出後會自動產生每日趨勢圖</div>
      </Card>
    );
  }

  const currentItem = stats[selectedIndex] || stats[stats.length - 1];

  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onToggleExpenseType(!isMyExpense)}
          className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground transition-colors"
        >
          <span>{isMyExpense ? "我的每日花費" : "群組每日花費"}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-end justify-between min-h-[110px]">
        <div className="space-y-0.5">
          <div className="text-2xl font-bold tracking-tight text-foreground">
            {formatMoney(currentItem?.amountMinor || 0, currency)}
          </div>
          <div className="text-xs text-muted font-medium">
            {formatDateLabel(currentItem?.date || "")}
          </div>
        </div>

        <div className="w-1/2 h-24">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stats}
              margin={{ top: 5, right: 0, left: 0, bottom: 0 }}
            >
              <Tooltip cursor={{ fill: "transparent" }} content={() => null} />
              <Bar
                dataKey="amountMinor"
                radius={[4, 4, 0, 0]}
                onClick={(_entry, index) => setSelectedIndex(index)}
                className="cursor-pointer"
              >
                {stats.map((_entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={index === selectedIndex ? "#F5A623" : "#F5A62380"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="flex justify-between px-1 text-[10px] text-muted font-mono mt-1">
            {stats.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.date + idx}
                  onClick={() => setSelectedIndex(idx)}
                  className="flex flex-col items-center cursor-pointer"
                >
                  <span className={isSelected ? "font-bold text-foreground" : "text-muted"}>
                    {formatDayNumber(item.date)}
                  </span>
                  {isSelected && <span className="w-3 h-0.5 bg-foreground mt-0.5 rounded-full" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}