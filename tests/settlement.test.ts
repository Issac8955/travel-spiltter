import { describe, it, expect } from "vitest";
import {
  calculateBaseAmount,
  calculateEqualSplit,
  calculateNetBalances,
  simplifyDebts,
  generateSettlementSummary,
} from "@/lib/settlement";
import { IExpense } from "@/types";

describe("Settlement Engine Unit Tests (規格書 Section 15)", () => {
  // 案例 1：基本平均分攤與 HKD Cents Rounding (HK$100 由 3 人分攤)
  it("案例 1: HK$100 三人分攤應為 33.34, 33.33, 33.33，總和精確為 100.00", () => {
    const amount = { amountMinor: 10000, currency: "HKD" as const };
    const baseAmount = { amountMinor: 10000, currency: "HKD" as const };
    const members = ["A", "B", "C"];

    const participants = calculateEqualSplit(amount, baseAmount, members);

    expect(participants).toHaveLength(3);
    // 按字母排序前 1 名補 1 cent
    expect(participants[0].baseAmount.amountMinor).toBe(3334);
    expect(participants[1].baseAmount.amountMinor).toBe(3333);
    expect(participants[2].baseAmount.amountMinor).toBe(3333);

    const sum = participants.reduce((acc, p) => acc + p.baseAmount.amountMinor, 0);
    expect(sum).toBe(10000);
  });

  // 案例 2：日圓分攤不含小數 (¥10,000 由 3 人分攤)
  it("案例 2: ¥10,000 三人分攤應為 3334, 3333, 3333，總和精確為 10000", () => {
    const amount = { amountMinor: 10000, currency: "JPY" as const };
    const baseAmount = { amountMinor: 10000, currency: "JPY" as const };
    const members = ["member-1", "member-2", "member-3"];

    const participants = calculateEqualSplit(amount, baseAmount, members);

    expect(participants[0].baseAmount.amountMinor).toBe(3334);
    expect(participants[1].baseAmount.amountMinor).toBe(3333);
    expect(participants[2].baseAmount.amountMinor).toBe(3333);

    const sum = participants.reduce((acc, p) => acc + p.baseAmount.amountMinor, 0);
    expect(sum).toBe(10000);
  });

 // 案例 3：外幣換算與平衡 (支出 ¥10,000 JPY，匯率 0.052，Base 為 HKD)
  it("案例 3: ¥10,000 匯率 0.052 換算為 HK$520.00，分攤後所有人結餘加總必為 0", () => {
    const jpyAmount = 10000;
    const rate = 0.052;
    const baseMoney = calculateBaseAmount(jpyAmount, "JPY", rate, "HKD");

    expect(baseMoney.amountMinor).toBe(52000); // 52000 cents = HK$520.00

    const members = ["Alex", "Bob", "Charlie"];
    const participants = calculateEqualSplit(
      { amountMinor: jpyAmount, currency: "JPY" },
      baseMoney,
      members
    );

    // 依字母順序：Alex, Bob, Charlie；餘數 1 分給 Alex
    expect(participants[0].memberId).toBe("Alex");
    expect(participants[0].baseAmount.amountMinor).toBe(17334);
    expect(participants[1].baseAmount.amountMinor).toBe(17333);
    expect(participants[2].baseAmount.amountMinor).toBe(17333);

    const dummyExpense: IExpense = {
      groupId: "group1",
      type: "EXPENSE",
      title: "日本晚餐",
      expenseDate: "2026-11-27",
      amount: { amountMinor: jpyAmount, currency: "JPY" },
      exchangeRate: rate,
      baseAmount: baseMoney,
      payerId: "Alex",
      participants,
      splitMethod: "EQUAL",
      deletedAt: null,
    };

    const balances = calculateNetBalances(members, [dummyExpense]);
    expect(balances["Alex"]).toBe(52000 - 17334); // +34666
    expect(balances["Bob"]).toBe(-17333);
    expect(balances["Charlie"]).toBe(-17333);

    const netSum = Object.values(balances).reduce((a, b) => a + b, 0);
    expect(netSum).toBe(0);
  });
  
  // 案例 4：債務最小化配對 (A +1000, B -400, C -600 -> B付A 400, C付A 600)
  it("案例 4: 貪婪化簡債務，只產生最少 2 筆交易", () => {
    const balances = {
      A: 1000,
      B: -400,
      C: -600,
    };

    const transactions = simplifyDebts(balances);
    expect(transactions).toHaveLength(2);
    expect(transactions).toEqual([
      { from: "C", to: "A", amountMinor: 600 },
      { from: "B", to: "A", amountMinor: 400 },
    ]);
  });

  // 案例 5：還款平帳與結餘更新 (新增 B 支付 A 400 還款後，B 結餘歸零)
  it("案例 5: 新增還款記錄後平帳，剩餘債務僅剩 C 付 A 600", () => {
    const settlementExpense: IExpense = {
      groupId: "group1",
      type: "SETTLEMENT",
      title: "還款",
      expenseDate: "2026-11-27",
      amount: { amountMinor: 400, currency: "HKD" },
      exchangeRate: 1,
      baseAmount: { amountMinor: 400, currency: "HKD" },
      payerId: "B",
      participants: [
        {
          memberId: "A",
          amount: { amountMinor: 400, currency: "HKD" },
          baseAmount: { amountMinor: 400, currency: "HKD" },
        },
      ],
      splitMethod: "CUSTOM",
      deletedAt: null,
    };

    const initialBalances: Record<string, number> = { A: 1000, B: -400, C: -600 };
    // 疊加還款
    const updatedBalances: Record<string, number> = { ...initialBalances };
    updatedBalances[settlementExpense.payerId] =
      (updatedBalances[settlementExpense.payerId] ?? 0) + settlementExpense.baseAmount.amountMinor;
    updatedBalances[settlementExpense.participants[0].memberId] =
      (updatedBalances[settlementExpense.participants[0].memberId] ?? 0) -
      settlementExpense.baseAmount.amountMinor;

    expect(updatedBalances["B"]).toBe(0);
    expect(updatedBalances["A"]).toBe(600);
    expect(updatedBalances["C"]).toBe(-600);

    const remainingTransactions = simplifyDebts(updatedBalances);
    expect(remainingTransactions).toHaveLength(1);
    expect(remainingTransactions[0]).toEqual({ from: "C", to: "A", amountMinor: 600 });
  });

  // 案例 6：Soft Delete 排除測試 (已標記 deletedAt 的開支不計算)
  it("案例 6: Soft Delete 的支出不計入 Net Balance", () => {
    const activeExpense: IExpense = {
      groupId: "group1",
      type: "EXPENSE",
      title: "午餐",
      expenseDate: "2026-11-27",
      amount: { amountMinor: 300, currency: "HKD" },
      exchangeRate: 1,
      baseAmount: { amountMinor: 300, currency: "HKD" },
      payerId: "A",
      participants: [
        {
          memberId: "B",
          amount: { amountMinor: 300, currency: "HKD" },
          baseAmount: { amountMinor: 300, currency: "HKD" },
        },
      ],
      splitMethod: "CUSTOM",
      deletedAt: null,
    };

    const deletedExpense: IExpense = {
      ...activeExpense,
      deletedAt: new Date(),
    };

    const balances = calculateNetBalances(["A", "B"], [activeExpense, deletedExpense]);
    expect(balances["A"]).toBe(300);
    expect(balances["B"]).toBe(-300);
  });

  // 結算文字複製格式測試
  it("結算文字輸出格式正確", () => {
    const text = generateSettlementSummary(
      "日本之旅",
      2480000,
      "HKD",
      [
        { from: "m1", to: "m2", amountMinor: 30000 },
        { from: "m3", to: "m2", amountMinor: 45000 },
      ],
      { m1: "Alex", m2: "阿哲", m3: "Chris" }
    );

    expect(text).toContain("【日本之旅 結算】");
    expect(text).toContain("總支出：HK$24,800.00");
    expect(text).toContain("• Alex → 阿哲：HK$300.00");
    expect(text).toContain("• Chris → 阿哲：HK$450.00");
  });
});