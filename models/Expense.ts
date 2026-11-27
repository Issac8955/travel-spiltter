import mongoose, { Schema, Model } from "mongoose";
import { IExpense } from "@/types";

const MoneySchema = new Schema(
  {
    amountMinor: { type: Number, required: true },
    currency: { type: String, enum: ["HKD", "JPY", "KRW", "NTD", "USD"], required: true },
  },
  { _id: false }
);

const SplitParticipantSchema = new Schema(
  {
    memberId: { type: Schema.Types.ObjectId, ref: "Group.members", required: true },
    amount: { type: MoneySchema, required: true },
    baseAmount: { type: MoneySchema, required: true },
  },
  { _id: false }
);

const ExpenseSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    type: { type: String, enum: ["EXPENSE", "SETTLEMENT"], default: "EXPENSE" },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    expenseDate: { type: String, required: true }, // "YYYY-MM-DD"
    amount: { type: MoneySchema, required: true },
    exchangeRate: { type: Number, required: true, default: 1 },
    baseAmount: { type: MoneySchema, required: true },
    payerId: { type: Schema.Types.ObjectId, ref: "Group.members", required: true },
    participants: { type: [SplitParticipantSchema], default: [] },
    splitMethod: { type: String, enum: ["EQUAL", "CUSTOM"], default: "EQUAL" },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// 規格書指定索引
ExpenseSchema.index({ groupId: 1, deletedAt: 1, expenseDate: -1, createdAt: -1 });
ExpenseSchema.index({ groupId: 1, deletedAt: 1, type: 1 });
ExpenseSchema.index({ payerId: 1 });

export const Expense: Model<IExpense> =
  (mongoose.models.Expense as Model<IExpense>) ||
  mongoose.model<IExpense>("Expense", ExpenseSchema as any);