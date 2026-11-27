import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Expense } from "@/models/Expense";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");

    const expenses = await Expense.find({
      groupId,
      type: "EXPENSE",
      deletedAt: null,
    }).sort({ expenseDate: 1 });

    const dailyMap: Record<string, number> = {};

    for (const exp of expenses) {
      const date = exp.expenseDate;
      if (!dailyMap[date]) dailyMap[date] = 0;

      if (memberId) {
        // 我的每日花費：只加總該成員承擔的份額
        const myPart = exp.participants.find((p: any) => p.memberId.toString() === memberId);
        if (myPart) {
          dailyMap[date] += myPart.baseAmount.amountMinor;
        }
      } else {
        // 群組總花費：整筆支出加總
        dailyMap[date] += exp.baseAmount.amountMinor;
      }
    }

    // 格式化為 Recharts 圖表所需陣列格式
    const stats = Object.entries(dailyMap).map(([date, amountMinor]) => ({
      date,
      amountMinor,
    }));

    return NextResponse.json({ success: true, data: stats });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}