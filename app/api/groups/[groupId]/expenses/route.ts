import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { Expense } from "@/models/Expense";
import { CreateExpenseSchema } from "@/schemas";
import {
  calculateBaseAmount,
  calculateEqualSplit,
  calculateCustomSplit,
} from "@/lib/settlement";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;

    const expenses = await Expense.find({
      groupId,
      deletedAt: null,
    }).sort({ expenseDate: -1, createdAt: -1 });

    return NextResponse.json({ success: true, data: expenses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    const body = await req.json();
    const validated = CreateExpenseSchema.parse(body);

    const group = await Group.findOne({ _id: groupId, deletedAt: null });
    if (!group) return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });

    // 1. 換算基準幣金額 (利用 Phase 3 引擎)
    const baseAmount = calculateBaseAmount(
      validated.amount.amountMinor,
      validated.amount.currency,
      validated.exchangeRate,
      group.baseCurrency
    );

    // 2. 計算分攤名單
    let participants: any[] = [];
    if (validated.splitMethod === "EQUAL") {
      const targetIds = validated.participantMemberIds || group.members.map((m: any) => m._id.toString());
      participants = calculateEqualSplit(validated.amount, baseAmount, targetIds);
    } else {
      if (!validated.customSplits || validated.customSplits.length === 0) {
        return NextResponse.json({ success: false, error: "自訂分攤必須提供分攤明細" }, { status: 400 });
      }
      participants = calculateCustomSplit(validated.amount, baseAmount, validated.customSplits);
    }

    // 3. 建立支出
    const expense = await Expense.create({
      groupId,
      type: validated.type,
      title: validated.title,
      expenseDate: validated.expenseDate,
      amount: validated.amount,
      exchangeRate: validated.exchangeRate,
      baseAmount,
      payerId: validated.payerId,
      participants,
      splitMethod: validated.splitMethod,
    });

    // 4. 匯率記憶機制 (Smart Pre-fill)：若非基準幣，更新 Group 的 defaultExchangeRates
    if (validated.amount.currency !== group.baseCurrency) {
      group.defaultExchangeRates[validated.amount.currency] = validated.exchangeRate;
      await group.save();
    }

    return NextResponse.json({ success: true, data: expense }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}