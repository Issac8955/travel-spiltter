import { z } from "zod";

export const CurrencySchema = z.enum(["HKD", "JPY", "KRW", "NTD", "USD"]);

export const MoneySchema = z.object({
  amountMinor: z.number().int().nonnegative(),
  currency: CurrencySchema,
});

export const CreateGroupSchema = z.object({
  name: z.string().min(1, "旅行名稱不能為空").max(50),
  baseCurrency: CurrencySchema.default("HKD"),
  creatorName: z.string().min(1, "創建者名稱不能為空").max(30),
  creatorAvatar: z.string().default("👨🏻‍💻"),
});

export const UpdateGroupSchema = z.object({
  name: z.string().min(1).max(50).optional(),
    defaultExchangeRates: z
    .object({
      HKD: z.number().positive().optional(),
      JPY: z.number().positive().optional(),
      KRW: z.number().positive().optional(),
      NTD: z.number().positive().optional(),
      USD: z.number().positive().optional(),
    })
    .optional(),
});

export const JoinGroupSchema = z.object({
  inviteCode: z.string().min(4).max(10),
});

export const AddMemberSchema = z.object({
  name: z.string().min(1, "成員名稱不能為空").max(30),
  avatar: z.string().default("👤"),
});

export const UpdateMemberSchema = z.object({
  name: z.string().min(1).max(30).optional(),
  avatar: z.string().optional(),
});

export const CreateExpenseSchema = z.object({
  type: z.enum(["EXPENSE", "SETTLEMENT"]).default("EXPENSE"),
  title: z.string().min(1, "支出名稱不能為空").max(100),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必須為 YYYY-MM-DD"),
  amount: MoneySchema,
  exchangeRate: z.number().positive().default(1),
  payerId: z.string().min(1, "必須指定付款人"),
  splitMethod: z.enum(["EQUAL", "CUSTOM"]).default("EQUAL"),
  // 若為 EQUAL，前端可傳參與者 ID 清單
  participantMemberIds: z.array(z.string()).optional(),
  // 若為 CUSTOM，傳入每個人承擔的原幣金額
  customSplits: z
    .array(
      z.object({
        memberId: z.string(),
        amountMinor: z.number().int().nonnegative(),
      })
    )
    .optional(),
});