"use client";

import React, { useState, useEffect } from "react";
import { X, Check, Calendar } from "lucide-react";
import { IGroup, SupportedCurrency } from "@/types";
import { getCurrencyFactor } from "@/lib/settlement";
import { getLocalDateString } from "@/lib/utils";

interface AddExpenseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  group: IGroup;
  activeMemberId: string | null;
  onExpenseAdded: () => void;
}

const CATEGORY_TAGS = ["餐飲", "交通", "門票", "購物", "住宿"];

const FALLBACK_RATES: Record<SupportedCurrency, number> = {
  HKD: 1,
  JPY: 0.052,
  KRW: 0.0058,
  NTD: 0.24,
  USD: 7.78,
};

export function AddExpenseSheet({
  isOpen,
  onClose,
  group,
  activeMemberId,
  onExpenseAdded,
}: AddExpenseSheetProps) {
  const [title, setTitle] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [currency, setCurrency] = useState<SupportedCurrency>(group.baseCurrency);
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [expenseDate, setExpenseDate] = useState(getLocalDateString());
  const [payerId, setPayerId] = useState<string>(
    activeMemberId || group.members[0]?._id?.toString() || ""
  );

  const [splitMethod, setSplitMethod] = useState<"EQUAL" | "CUSTOM">("EQUAL");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setAmountStr("");
      setCurrency(group.baseCurrency);
      setExchangeRate(1);
      setExpenseDate(getLocalDateString());
      setPayerId(activeMemberId || group.members[0]?._id?.toString() || "");
      setSplitMethod("EQUAL");
      setSelectedMembers(group.members.map((m: any) => m._id.toString()));
      setCustomAmounts({});
      setError("");
    }
  }, [isOpen, group, activeMemberId]);

    const handleCurrencyChange = (newCurr: SupportedCurrency) => {
    setCurrency(newCurr);
    if (newCurr === group.baseCurrency) {
      setExchangeRate(1);
    } else {
      const savedRate = group.defaultExchangeRates?.[newCurr] ?? FALLBACK_RATES[newCurr] ?? 1;
      setExchangeRate(savedRate);
    }
  };

  const handleSelectAll = () => {
    setSelectedMembers(group.members.map((m: any) => m._id.toString()));
  };

  const handleClearAll = () => {
    setSelectedMembers([]);
  };

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("請輸入支出名稱");
      return;
    }

    const numAmount = parseFloat(amountStr);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("請輸入有效的支出金額");
      return;
    }

    const factor = getCurrencyFactor(currency);
    const amountMinor = Math.round(numAmount * factor);

    if (splitMethod === "EQUAL") {
      if (selectedMembers.length === 0) {
        setError("請至少勾選一位分攤成員");
        return;
      }
    } else {
      let customSumMinor = 0;
      const customSplits: { memberId: string; amountMinor: number }[] = [];

      for (const m of group.members) {
        const mId = m._id?.toString() || "";
        const mVal = parseFloat(customAmounts[mId] || "0");
        if (mVal > 0) {
          const mMinor = Math.round(mVal * factor);
          customSumMinor += mMinor;
          customSplits.push({ memberId: mId, amountMinor: mMinor });
        }
      }

      if (customSumMinor !== amountMinor) {
        setError(
          `自訂分攤金額總和 (${customSumMinor / factor}) 與總支出 (${numAmount}) 不符，差額：${
            (amountMinor - customSumMinor) / factor
          }`
        );
        return;
      }
    }

    setLoading(true);
    try {
      const payload: any = {
        type: "EXPENSE",
        title: title.trim(),
        expenseDate,
        amount: {
          amountMinor,
          currency,
        },
        exchangeRate: currency === group.baseCurrency ? 1 : Number(exchangeRate),
        payerId,
        splitMethod,
      };

      if (splitMethod === "EQUAL") {
        payload.participantMemberIds = selectedMembers;
      } else {
        payload.customSplits = group.members
          .map((m: any) => {
            const mId = m._id?.toString() || "";
            const mVal = parseFloat(customAmounts[mId] || "0");
            return {
              memberId: mId,
              amountMinor: Math.round(mVal * factor),
            };
          })
          .filter((item: any) => item.amountMinor > 0);
      }

      const res = await fetch(`/api/groups/${group._id}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      onExpenseAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || "新增支出失敗");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-card rounded-t-[24px] max-h-[90vh] flex flex-col shadow-2xl z-10 animate-in slide-in-from-bottom duration-200 border-t border-border">
        <div className="w-full flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-muted/30 rounded-full" />
        </div>

        <div className="px-5 py-2 flex items-center justify-between border-b border-border/40">
          <h2 className="text-lg font-bold text-foreground">新增旅行支出</h2>
          <button onClick={onClose} className="p-1 rounded-full text-muted hover:bg-muted/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="p-2.5 bg-expense/10 border border-expense/20 rounded-btn text-xs text-expense font-medium">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-muted">支出名稱</label>
              <div className="flex gap-1">
                {CATEGORY_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTitle(tag)}
                    className="px-2 py-0.5 rounded-full text-[10px] bg-background border border-border/60 hover:bg-muted/10 text-muted"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="例如：一蘭拉麵、迪士尼門票"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted">金額與幣別</label>
            <div className="flex gap-2 mt-1">
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value as SupportedCurrency)}
                className="w-24 px-2 py-2 border border-border rounded-btn text-sm font-semibold bg-background focus:outline-none focus:border-primary"
              >
                <option value="HKD">HKD</option>
                <option value="JPY">JPY</option>
                <option value="KRW">KRW</option>
                <option value="NTD">NTD</option>
                <option value="USD">USD</option>
              </select>
              <input
                type="text"
                inputMode={currency === "HKD" || currency === "USD" ? "decimal" : "numeric"}
                placeholder="0"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="flex-1 px-3 py-2 border border-border rounded-btn text-lg font-bold text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {currency !== group.baseCurrency && (
            <div className="p-3 bg-primary-light/50 border border-primary/20 rounded-btn flex items-center justify-between">
              <div className="text-xs">
                <span className="font-semibold text-foreground">外幣折算匯率</span>
                <div className="text-[10px] text-muted">
                  1 {currency} = {exchangeRate} {group.baseCurrency}
                </div>
              </div>
              <input
                type="number"
                step="0.0001"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                className="w-24 px-2 py-1 bg-card border border-border rounded-btn text-xs text-right font-mono font-bold focus:outline-none focus:border-primary"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-muted flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> 消費日期
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted">誰支付的？</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {group.members.map((m: any) => {
                const isPayer = (m._id || m.id) === payerId;
                return (
                  <button
                    key={m._id || m.id}
                    type="button"
                    onClick={() => setPayerId(m._id || m.id)}
                    className={`flex items-center gap-2 p-2 rounded-btn border transition-colors ${
                      isPayer
                        ? "bg-primary-light border-primary/40 text-foreground font-semibold"
                        : "border-border/60 hover:bg-muted/10 text-muted"
                    }`}
                  >
                    <span className="text-lg">{m.avatar}</span>
                    <span className="text-xs truncate">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-border/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted">分攤成員</label>
                <div className="flex gap-1 text-[11px] bg-muted/10 p-0.5 rounded-btn">
                  <button
                    type="button"
                    onClick={() => setSplitMethod("EQUAL")}
                    className={`px-2 py-0.5 rounded-btn ${
                      splitMethod === "EQUAL" ? "bg-card font-bold shadow-sm" : "text-muted"
                    }`}
                  >
                    平均
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMethod("CUSTOM")}
                    className={`px-2 py-0.5 rounded-btn ${
                      splitMethod === "CUSTOM" ? "bg-card font-bold shadow-sm" : "text-muted"
                    }`}
                  >
                    自訂金額
                  </button>
                </div>
              </div>

              {splitMethod === "EQUAL" && (
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-primary hover:underline text-[11px]"
                  >
                    全選
                  </button>
                  <span className="text-muted text-[11px]">/</span>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-muted hover:underline text-[11px]"
                  >
                    清空
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {group.members.map((m: any) => {
                const mId = m._id?.toString() || "";
                const isSelected = selectedMembers.includes(mId);

                return (
                  <div
                    key={mId}
                    className="flex items-center justify-between p-2 rounded-btn bg-background/50 border border-border/50"
                  >
                    <div className="flex items-center gap-2">
                      {splitMethod === "EQUAL" && (
                        <button
                          type="button"
                          onClick={() => toggleMember(mId)}
                          className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-white"
                              : "border-border bg-card"
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>
                      )}
                      <span className="text-lg">{m.avatar}</span>
                      <span className="text-xs font-medium">{m.name}</span>
                    </div>

                    {splitMethod === "CUSTOM" && (
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted font-mono">{currency}</span>
                        <input
                          type="text"
                          inputMode={currency === "HKD" ? "decimal" : "numeric"}
                          placeholder="0"
                          value={customAmounts[mId] || ""}
                          onChange={(e) =>
                            setCustomAmounts({
                              ...customAmounts,
                              [mId]: e.target.value,
                            })
                          }
                          className="w-20 px-2 py-1 text-xs border border-border rounded-btn text-right font-bold focus:outline-none focus:border-primary"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 safe-bottom">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary text-white font-bold rounded-btn shadow-md hover:bg-primary-hover active:scale-95 disabled:opacity-50 transition-all text-sm"
            >
              {loading ? "儲存中..." : "儲存支出"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}