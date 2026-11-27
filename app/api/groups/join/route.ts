import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { JoinGroupSchema } from "@/schemas";

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const validated = JoinGroupSchema.parse(body);

    const group = await Group.findOne({
      inviteCode: validated.inviteCode.toUpperCase().trim(),
      deletedAt: null,
    });

    if (!group) {
      return NextResponse.json(
        { success: false, error: "找不到對應的旅行邀請碼" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        groupId: group._id,
        name: group.name,
        baseCurrency: group.baseCurrency,
        members: group.members,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}