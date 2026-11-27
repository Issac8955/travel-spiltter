import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { Expense } from "@/models/Expense";
import { calculateNetBalances } from "@/lib/settlement";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;

    const group = await Group.findOne({ _id: groupId, deletedAt: null });
    if (!group) return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });

    const expenses = await Expense.find({ groupId, deletedAt: null });
    const memberIds = group.members.map((m: any) => m._id.toString());

    // 計算各成員 Net Balance
    const balances = calculateNetBalances(memberIds, expenses);

    // 計算群組總支出 (僅加總一般開銷 EXPENSE，排除 SETTLEMENT)
    const totalExpenseMinor = expenses
      .filter((e) => e.type === "EXPENSE")
      .reduce((sum, e) => sum + e.baseAmount.amountMinor, 0);

    return NextResponse.json({
      success: true,
      data: {
        baseCurrency: group.baseCurrency,
        totalExpenseMinor,
        balances,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}