import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Group } from "@/models/Group";
import { CreateGroupSchema } from "@/schemas";
import { generateInviteCode } from "@/lib/invite";

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const validated = CreateGroupSchema.parse(body);

    // 產生唯一 6 位 inviteCode
    let inviteCode = generateInviteCode(6);
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 5) {
      const existing = await Group.findOne({ inviteCode });
      if (!existing) {
        isUnique = true;
      } else {
        inviteCode = generateInviteCode(6);
        attempts++;
      }
    }

    const newGroup = await Group.create({
      name: validated.name,
      baseCurrency: validated.baseCurrency,
      inviteCode,
      defaultExchangeRates: {
        HKD: 1,
        JPY: 0.052,
        KRW: 0.0058,
        NTD: 0.24,
        USD: 7.78,
      },
      members: [
        {
          name: validated.creatorName,
          avatar: validated.creatorAvatar,
        },
      ],
    });

    return NextResponse.json({ success: true, data: newGroup }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}