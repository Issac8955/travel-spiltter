import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { Expense } from "@/models/Expense";
import {
  calculateNetBalances,
  simplifyDebts,
  generateSettlementSummary,
} from "@/lib/settlement";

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

    const balances = calculateNetBalances(memberIds, expenses);
    const transactions = simplifyDebts(balances);

    const totalExpenseMinor = expenses
      .filter((e) => e.type === "EXPENSE")
      .reduce((sum, e) => sum + e.baseAmount.amountMinor, 0);

    const memberNames: Record<string, string> = {};
    for (const m of group.members) {
      memberNames[(m as any)._id.toString()] = m.name;
    }

    const summaryText = generateSettlementSummary(
      group.name,
      totalExpenseMinor,
      group.baseCurrency,
      transactions,
      memberNames
    );

    return NextResponse.json({
      success: true,
      data: {
        transactions,
        summaryText,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}