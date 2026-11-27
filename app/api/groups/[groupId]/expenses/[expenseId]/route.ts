import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Expense } from "@/models/Expense";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ groupId: string; expenseId: string }> }
) {
  try {
    await connectDB();
    const { groupId, expenseId } = await params;

    const expense = await Expense.findOne({ _id: expenseId, groupId, deletedAt: null });
    if (!expense) return NextResponse.json({ success: false, error: "支出紀錄不存在" }, { status: 404 });

    return NextResponse.json({ success: true, data: expense });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ groupId: string; expenseId: string }> }
) {
  try {
    await connectDB();
    const { groupId, expenseId } = await params;

    // 依規格書執行 Soft Delete
    const expense = await Expense.findOneAndUpdate(
      { _id: expenseId, groupId, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );

    if (!expense) return NextResponse.json({ success: false, error: "支出紀錄不存在" }, { status: 404 });

    return NextResponse.json({ success: true, message: "支出已刪除 (Soft Deleted)" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}