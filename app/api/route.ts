import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      message: "MongoDB 連線成功！Phase 2 設定正常",
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message: error.message || "資料庫連線失敗，請檢查 .env.local 內的 MONGODB_URI",
      },
      { status: 500 }
    );
  }
}