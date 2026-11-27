"use client";

import React, { useState } from "react";
import { Copy, ChevronRight, ArrowRight, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SimplifiedTransaction, formatMoney } from "@/lib/settlement";
import { SupportedCurrency, IMember } from "@/types";

interface DebtCardProps {
  transactions: SimplifiedTransaction[];
  members: IMember[];
  currency: SupportedCurrency;
  summaryText: string;
  onSettleUp: (transaction: SimplifiedTransaction) => void;
  onViewAll: () => void;
}

export function DebtCard({
  transactions,
  members,
  currency,
  summaryText,
  onSettleUp,
  onViewAll,
}: DebtCardProps) {
  const [copied, setCopied] = useState(false);

  const getMember = (id: string) => {
    return members.find((m: any) => (m._id || m.id) === id) || { name: "旅伴", avatar: "👤" };
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      alert("複製失敗，請手動複製");
    }
  };

  return (
    <Card className="space-y-3">
      {/* 標題與操作列 */}
      <div className="flex items-center justify-between pb-2 border-b border-border/40">
        <span className="font-bold text-sm text-foreground">債務關係</span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-light text-primary text-[11px] font-medium hover:bg-primary/20 transition-colors"
            title="複製結算結果至 WhatsApp / Signal"
          >
            {copied ? <Check className="w-3 h-3 text-income" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? "已複製" : "複製結算"}</span>
          </button>
          <button
            onClick={onViewAll}
            className="flex items-center text-xs text-muted hover:text-foreground transition-colors"
          >
            <span>查看全部</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 債務轉帳列表 */}
      {transactions.length === 0 ? (
        <div className="text-center py-5 text-xs text-muted">
          🎉 目前所有帳目已平衡，無須互相轉帳！
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {transactions.slice(0, 3).map((t, idx) => {
            const debtor = getMember(t.from);
            const creditor = getMember(t.to);

            return (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-card bg-background/60 border border-border/40"
              >
                {/* 債務人 */}
                <div className="flex flex-col items-center w-14 shrink-0">
                  <div className="w-8 h-8 rounded-full bg-card shadow-sm flex items-center justify-center text-base">
                    {debtor.avatar}
                  </div>
                  <span className="text-[11px] font-medium mt-1 truncate max-w-[56px] text-center">
                    {debtor.name}
                  </span>
                </div>

                {/* 中央箭頭與需支付金額 */}
                <div className="flex-1 flex flex-col items-center px-2">
                  <span className="text-[10px] text-muted">需支付</span>
                  <div className="w-full flex items-center justify-center gap-1 my-0.5">
                    <div className="h-[1px] bg-border flex-1" />
                    <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  </div>
                  <span className="text-xs font-bold text-foreground">
                    {formatMoney(t.amountMinor, currency)}
                  </span>
                </div>

                {/* 債權人 */}
                <div className="flex flex-col items-center w-14 shrink-0">
                  <div className="w-8 h-8 rounded-full bg-card shadow-sm flex items-center justify-center text-base">
                    {creditor.avatar}
                  </div>
                  <span className="text-[11px] font-medium mt-1 truncate max-w-[56px] text-center">
                    {creditor.name}
                  </span>
                </div>

                {/* 還款操作按鈕 */}
                <div className="pl-2">
                  <button
                    onClick={() => onSettleUp(t)}
                    className="px-2 py-1 bg-primary text-white text-[10px] font-semibold rounded-btn hover:bg-primary-hover active:scale-95 shadow-sm transition-all whitespace-nowrap"
                  >
                    還款
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}