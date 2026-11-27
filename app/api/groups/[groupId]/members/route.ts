import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { AddMemberSchema } from "@/schemas";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    const body = await req.json();
    const validated = AddMemberSchema.parse(body);

    const group = await Group.findOne({ _id: groupId, deletedAt: null });
    if (!group) {
      return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });
    }

    if (group.members.length >= 20) {
      return NextResponse.json({ success: false, error: "旅行成員人數已達上限 (20 人)" }, { status: 400 });
    }

    group.members.push({
      name: validated.name,
      avatar: validated.avatar,
      createdAt: new Date(),
    });

    await group.save();
    const newMember = group.members[group.members.length - 1];

    return NextResponse.json({ success: true, data: newMember }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}