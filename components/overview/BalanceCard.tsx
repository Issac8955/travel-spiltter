"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/settlement";
import { SupportedCurrency, IMember } from "@/types";

interface BalanceCardProps {
  member: IMember | null;
  balanceMinor: number;
  currency: SupportedCurrency;
  onViewAll: () => void;
}

export function BalanceCard({
  member,
  balanceMinor,
  currency,
  onViewAll,
}: BalanceCardProps) {
  const isPositive = balanceMinor > 0;
  const isZero = balanceMinor === 0;

  return (
    <Card>
      <div className="flex items-center justify-between pb-2 border-b border-border/40">
        <span className="font-bold text-sm text-foreground">結餘</span>
        <button
          onClick={onViewAll}
          className="flex items-center text-xs text-muted hover:text-foreground transition-colors"
        >
          <span>查看全部</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-primary-light flex items-center justify-center text-base">
            {member?.avatar || "👤"}
          </div>
          <span className="font-semibold text-sm text-foreground">
            {member?.name || "成員"}
          </span>
        </div>

        <div className="text-right">
          <div
            className={`font-bold text-base ${
              isZero
                ? "text-muted"
                : isPositive
                ? "text-income"
                : "text-expense"
            }`}
          >
            {isPositive && "+"}
            {formatMoney(balanceMinor, currency)}
          </div>
          <div className="text-[10px] text-muted">
            {isZero ? "已平衡" : isPositive ? "應收款項" : "應付結欠"}
          </div>
        </div>
      </div>
    </Card>
  );
}