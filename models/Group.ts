import mongoose, { Schema, Model } from "mongoose";
import { IGroup, IMember } from "@/types";

const MemberSchema = new Schema<IMember>(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
    avatar: { type: String, default: "👤" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const GroupSchema = new Schema<IGroup>(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    baseCurrency: { type: String, enum: ["HKD", "JPY", "KRW", "NTD", "USD"], default: "HKD" },
    inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    defaultExchangeRates: {
      HKD: { type: Number, default: 1 },
      JPY: { type: Number, default: 0.052 },
      KRW: { type: Number, default: 0.0058 },
      NTD: { type: Number, default: 0.24 },
      USD: { type: Number, default: 7.78 },
    },
    members: { type: [MemberSchema], default: [] },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// 索引優化
GroupSchema.index({ inviteCode: 1 }, { unique: true });

export const Group: Model<IGroup> =
  mongoose.models.Group || mongoose.model<IGroup>("Group", GroupSchema);