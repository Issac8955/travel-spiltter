import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { Expense } from "@/models/Expense";
import { UpdateMemberSchema } from "@/schemas";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ groupId: string; memberId: string }> }
) {
  try {
    await connectDB();
    const { groupId, memberId } = await params;
    const body = await req.json();
    const validated = UpdateMemberSchema.parse(body);

    const group = await Group.findOne({ _id: groupId, deletedAt: null });
    if (!group) return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });

    const member = group.members.find((m: any) => m._id?.toString() === memberId);
    if (!member) return NextResponse.json({ success: false, error: "成員不存在" }, { status: 404 });

    if (validated.name) member.name = validated.name;
    if (validated.avatar) member.avatar = validated.avatar;

    await group.save();
    return NextResponse.json({ success: true, data: member });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ groupId: string; memberId: string }> }
) {
  try {
    await connectDB();
    const { groupId, memberId } = await params;

    // 檢查是否有關聯之有效支出（付款人或分攤人）
    const hasExpenses = await Expense.findOne({
      groupId,
      deletedAt: null,
      $or: [{ payerId: memberId }, { "participants.memberId": memberId }],
    });

    if (hasExpenses) {
      return NextResponse.json(
        { success: false, error: "此成員已有相關支出紀錄，無法直接刪除" },
        { status: 400 }
      );
    }

    const group = await Group.findOne({ _id: groupId, deletedAt: null });
    if (!group) return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });

    // 用原生 filter 移除成員
    group.members = group.members.filter((m: any) => m._id?.toString() !== memberId);
    await group.save();

    return NextResponse.json({ success: true, message: "成員已移除" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}