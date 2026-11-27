"use client";

import React, { useState } from "react";
import { Share2, Users, Settings, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { IGroup } from "@/types";

interface ManagementCardProps {
  group: IGroup;
  onOpenSettings: () => void;
  onOpenMembers: () => void;
}

export function ManagementCard({
  group,
  onOpenSettings,
  onOpenMembers,
}: ManagementCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    const text = `邀請你加入旅行「${group.name}」分賬！\n邀請碼：${group.inviteCode}\n點擊連結加入：${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      alert("複製失敗");
    }
  };

  return (
    <Card className="space-y-3">
      <div className="font-bold text-sm text-foreground">管理功能</div>

      <div className="grid grid-cols-3 gap-2 pt-1">
        <button
          onClick={handleCopyInvite}
          className="flex flex-col items-center justify-center p-3 rounded-btn bg-background hover:bg-muted/10 border border-border/50 transition-colors"
        >
          {copied ? (
            <Check className="w-5 h-5 text-income mb-1" />
          ) : (
            <Share2 className="w-5 h-5 text-primary mb-1" />
          )}
          <span className="text-[11px] font-medium text-foreground">
            {copied ? "已複製連結" : "邀請旅伴"}
          </span>
        </button>

        <button
          onClick={onOpenMembers}
          className="flex flex-col items-center justify-center p-3 rounded-btn bg-background hover:bg-muted/10 border border-border/50 transition-colors"
        >
          <Users className="w-5 h-5 text-primary mb-1" />
          <span className="text-[11px] font-medium text-foreground">旅伴名單</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="flex flex-col items-center justify-center p-3 rounded-btn bg-background hover:bg-muted/10 border border-border/50 transition-colors"
        >
          <Settings className="w-5 h-5 text-primary mb-1" />
          <span className="text-[11px] font-medium text-foreground">旅行設定</span>
        </button>
      </div>
    </Card>
  );
}