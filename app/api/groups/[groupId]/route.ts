import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { UpdateGroupSchema } from "@/schemas";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    const group = await Group.findOne({ _id: groupId, deletedAt: null });

    if (!group) {
      return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: group });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    const body = await req.json();
    const validated = UpdateGroupSchema.parse(body);

    const group = await Group.findOneAndUpdate(
      { _id: groupId, deletedAt: null },
      { $set: validated },
      { new: true }
    );

    if (!group) {
      return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: group });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    await connectDB();
    const { groupId } = await params;
    // 依規格書執行 Soft Delete
    const group = await Group.findOneAndUpdate(
      { _id: groupId, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );

    if (!group) {
      return NextResponse.json({ success: false, error: "旅行不存在" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "旅行已移至垃圾桶 (Soft Deleted)" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}