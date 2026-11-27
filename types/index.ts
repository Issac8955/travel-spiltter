export type SupportedCurrency = "HKD" | "JPY" | "KRW" | "NTD" | "USD";

export interface Money {
  amountMinor: number; // 整數：HKD 為 cents, JPY 為 yen, KRW 為 won
  currency: SupportedCurrency;
}

export interface IMember {
  _id?: string;
  name: string;
  avatar: string; // Emoji 字元、預設 Icon 名稱或 Initial
  createdAt?: Date;
}

export interface ISplitParticipant {
  memberId: string;
  amount: Money;      // 原幣分攤額
  baseAmount: Money;  // 基準幣分攤額
}

export interface IGroup {
  _id?: string;
  name: string;
  baseCurrency: SupportedCurrency;
  inviteCode: string; // 6-8 位隨機防混淆大寫英數字
  defaultExchangeRates: {
    HKD: number;
    JPY: number;
    KRW: number;
    NTD?: number;
    USD?: number;
  };
  members: IMember[];
  deletedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IExpense {
  _id?: string;
  groupId: string;
  type: "EXPENSE" | "SETTLEMENT";
  title: string;
  expenseDate: string; // 純日期字串 "YYYY-MM-DD"
  amount: Money;
  exchangeRate: number;
  baseAmount: Money;
  payerId: string;
  participants: ISplitParticipant[];
  splitMethod: "EQUAL" | "CUSTOM";
  deletedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}