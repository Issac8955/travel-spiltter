import { Money, SupportedCurrency, ISplitParticipant, IExpense } from "@/types";

/**
 * 貨幣顯示格式化（HKD / USD 保留 2 位小數，JPY / KRW / NTD 不帶小數）
 */
export function formatMoney(amountMinor: number, currency: SupportedCurrency): string {
  if (currency === "HKD") {
    const dollars = amountMinor / 100;
    return `HK$${dollars.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (currency === "USD") {
    const dollars = amountMinor / 100;
    return `US$${dollars.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (currency === "JPY") {
    return `¥${Math.round(amountMinor).toLocaleString("en-US")}`;
  }
  if (currency === "KRW") {
    return `₩${Math.round(amountMinor).toLocaleString("en-US")}`;
  }
  if (currency === "NTD") {
    return `NT$${Math.round(amountMinor).toLocaleString("en-US")}`;
  }
  return `${amountMinor}`;
}

// 取得各貨幣對應基準倍率（HKD / USD 1 元 = 100 minor units；JPY / KRW / NTD 1 元 = 1 minor unit）
export function getCurrencyFactor(currency: SupportedCurrency): number {
  if (currency === "HKD" || currency === "USD") return 100;
  return 1;
}

/**
 * 1. 外幣整筆換算基準幣（考慮 minor units 轉換）
 * 例如：JPY 10000 -> 10000 JPY * 0.052 = 520 HKD -> 520 * 100 = 52000 cents
 */
export function calculateBaseAmount(
  amountMinor: number,
  currency: SupportedCurrency,
  exchangeRate: number,
  baseCurrency: SupportedCurrency
): Money {
  const fromFactor = getCurrencyFactor(currency);
  const toFactor = getCurrencyFactor(baseCurrency);

  // 轉為貨幣主要單位 (Major Unit) -> 乘匯率 -> 轉為基準幣 Minor Units
  const majorAmount = amountMinor / fromFactor;
  const convertedMajor = majorAmount * exchangeRate;
  const baseMinor = Math.round(convertedMajor * toFactor);

  return {
    amountMinor: baseMinor,
    currency: baseCurrency,
  };
}

/**
 * 2. 平均分攤計算（依 memberId 字母升冪排序處理餘數）
 */
export function calculateEqualSplit(
  amount: Money,
  baseAmount: Money,
  memberIds: string[]
): ISplitParticipant[] {
  if (memberIds.length === 0) return [];

  // 按字母順序升冪排序，確保結果唯一確定
  const sortedIds = [...memberIds].sort();
  const n = sortedIds.length;

  const baseShareOriginal = Math.floor(amount.amountMinor / n);
  const remainderOriginal = amount.amountMinor % n;

  const baseShareBase = Math.floor(baseAmount.amountMinor / n);
  const remainderBase = baseAmount.amountMinor % n;

  return sortedIds.map((id, index) => {
    const originalShare = baseShareOriginal + (index < remainderOriginal ? 1 : 0);
    const baseShare = baseShareBase + (index < remainderBase ? 1 : 0);

    return {
      memberId: id,
      amount: {
        amountMinor: originalShare,
        currency: amount.currency,
      },
      baseAmount: {
        amountMinor: baseShare,
        currency: baseAmount.currency,
      },
    };
  });
}

/**
 * 3. 自訂金額分攤計算（處理比例換算差額）
 */
export function calculateCustomSplit(
  totalAmount: Money,
  totalBaseAmount: Money,
  items: { memberId: string; amountMinor: number }[]
): ISplitParticipant[] {
  const sumOriginal = items.reduce((acc, curr) => acc + curr.amountMinor, 0);
  if (sumOriginal !== totalAmount.amountMinor) {
    throw new Error("自訂分攤金額總和必須等於原幣總支出金額");
  }

  // 排序：金額大者優先；金額相同則依 memberId 排序
  const sorted = [...items].sort((a, b) => {
    if (b.amountMinor !== a.amountMinor) return b.amountMinor - a.amountMinor;
    return a.memberId.localeCompare(b.memberId);
  });

  const participants: ISplitParticipant[] = [];
  let allocatedBase = 0;

  for (const item of sorted) {
    const rawBase = Math.round(
      (totalBaseAmount.amountMinor * item.amountMinor) / totalAmount.amountMinor
    );
    participants.push({
      memberId: item.memberId,
      amount: {
        amountMinor: item.amountMinor,
        currency: totalAmount.currency,
      },
      baseAmount: {
        amountMinor: rawBase,
        currency: totalBaseAmount.currency,
      },
    });
    allocatedBase += rawBase;
  }

  // 若出現進位微差，差額補入首位（金額最大者）
  const diff = totalBaseAmount.amountMinor - allocatedBase;
  if (diff !== 0 && participants.length > 0) {
    participants[0].baseAmount.amountMinor += diff;
  }

  return participants;
}

/**
 * 4. 計算各成員淨結餘 Net Balance
 * Net Balance = 付款總額 - 承擔分攤總額
 */
export function calculateNetBalances(
  memberIds: string[],
  expenses: IExpense[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of memberIds) {
    balances[id] = 0;
  }

  for (const exp of expenses) {
    if (exp.deletedAt !== null) continue; // 排除 Soft Delete

    // 付款人增加應收
    if (balances[exp.payerId] !== undefined) {
      balances[exp.payerId] += exp.baseAmount.amountMinor;
    }

    // 分攤成員增加應付
    for (const p of exp.participants) {
      if (balances[p.memberId] !== undefined) {
        balances[p.memberId] -= p.baseAmount.amountMinor;
      }
    }
  }

  return balances;
}

export interface SimplifiedTransaction {
  from: string; // 債務人 (Debtor)
  to: string;   // 債權人 (Creditor)
  amountMinor: number;
}

/**
 * 5. 最小交易數化簡演算法 (Greedy Debt Simplification)
 */
export function simplifyDebts(balances: Record<string, number>): SimplifiedTransaction[] {
  // 分離債權人與債務人
  const creditors: { memberId: string; amount: number }[] = [];
  const debtors: { memberId: string; amount: number }[] = [];

  for (const [memberId, balance] of Object.entries(balances)) {
    if (balance > 0) {
      creditors.push({ memberId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ memberId, amount: Math.abs(balance) });
    }
  }

  // 排序：餘額大者優先
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transactions: SimplifiedTransaction[] = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];

    const settleAmount = Math.min(creditor.amount, debtor.amount);
    if (settleAmount > 0) {
      transactions.push({
        from: debtor.memberId,
        to: creditor.memberId,
        amountMinor: settleAmount,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount === 0) cIdx++;
    if (debtor.amount === 0) dIdx++;
  }

  return transactions;
}

/**
 * 6. 一鍵複製結算文字產生器
 */
export function generateSettlementSummary(
  groupName: string,
  totalBaseExpenseMinor: number,
  baseCurrency: SupportedCurrency,
  transactions: SimplifiedTransaction[],
  memberNames: Record<string, string>
): string {
  const formattedTotal = formatMoney(totalBaseExpenseMinor, baseCurrency);

  if (transactions.length === 0) {
    return `【${groupName} 結算】\n總支出：${formattedTotal}\n\n目前所有帳目已平衡，無須互相轉帳。`;
  }

  const lines = transactions.map((t) => {
    const fromName = memberNames[t.from] || t.from;
    const toName = memberNames[t.to] || t.to;
    const amountStr = formatMoney(t.amountMinor, baseCurrency);
    return `• ${fromName} → ${toName}：${amountStr}`;
  });

  return `【${groupName} 結算】\n總支出：${formattedTotal}\n\n建議轉帳：\n${lines.join("\n")}`;
}