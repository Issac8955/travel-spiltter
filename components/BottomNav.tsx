"use client";

import React from "react";
import { BarChart2, FileText, Plus, PieChart, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenAddExpense: () => void;
}

export function BottomNav({
  currentTab,
  onTabChange,
  onOpenAddExpense,
}: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
      <div className="w-full max-w-md bg-card/95 backdrop-blur-md border-t border-border/50 px-4 pt-2 safe-bottom pointer-events-auto flex items-center justify-around">
        {/* 1. 總覽 */}
        <button
          onClick={() => onTabChange("overview")}
          className={cn(
            "flex flex-col items-center justify-center w-12 py-1 transition-colors",
            currentTab === "overview" ? "text-primary font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <BarChart2 className="w-6 h-6 stroke-[2.2]" />
          <span className="text-[10px] mt-0.5">總覽</span>
        </button>

        {/* 2. 支出清單 */}
        <button
          onClick={() => onTabChange("expenses")}
          className={cn(
            "flex flex-col items-center justify-center w-12 py-1 transition-colors",
            currentTab === "expenses" ? "text-primary font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <FileText className="w-6 h-6 stroke-[2.2]" />
          <span className="text-[10px] mt-0.5">支出</span>
        </button>

        {/* 3. 中央大型暖黃 + 按鈕 */}
        <div className="relative -top-3 flex items-center justify-center">
          <button
            onClick={onOpenAddExpense}
            className="w-14 h-12 bg-primary hover:bg-primary-hover active:scale-95 text-white rounded-btn flex items-center justify-center shadow-md transition-transform"
            aria-label="新增支出"
          >
            <Plus className="w-7 h-7 stroke-[3]" />
          </button>
        </div>

        {/* 4. 結餘/還款 */}
        <button
          onClick={() => onTabChange("settlement")}
          className={cn(
            "flex flex-col items-center justify-center w-12 py-1 transition-colors",
            currentTab === "settlement" ? "text-primary font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <PieChart className="w-6 h-6 stroke-[2.2]" />
          <span className="text-[10px] mt-0.5">結餘</span>
        </button>

        {/* 5. 設定 */}
        <button
          onClick={() => onTabChange("settings")}
          className={cn(
            "flex flex-col items-center justify-center w-12 py-1 transition-colors",
            currentTab === "settings" ? "text-primary font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <Settings className="w-6 h-6 stroke-[2.2]" />
          <span className="text-[10px] mt-0.5">設定</span>
        </button>
      </div>
    </nav>
  );
}