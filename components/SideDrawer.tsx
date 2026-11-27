"use client";

import React, { useState } from "react";
import { X, Plus, LogIn, Plane, Check } from "lucide-react";
import { VisitedGroup } from "@/lib/useLocalStorage";

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  visitedGroups: VisitedGroup[];
  activeGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onOpenCreateModal: () => void;
  onOpenJoinModal: () => void;
}

export function SideDrawer({
  isOpen,
  onClose,
  visitedGroups,
  activeGroupId,
  onSelectGroup,
  onOpenCreateModal,
  onOpenJoinModal,
}: SideDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* 黑色半透明背景遮罩 */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 左側抽屜主體 */}
      <div className="relative w-72 max-w-[80%] bg-card h-full shadow-2xl flex flex-col z-10 safe-top safe-bottom p-5 animate-in slide-in-from-left duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plane className="w-5 h-5 text-primary" /> 我的旅行
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-muted hover:bg-muted/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 旅行清單 */}
        <div className="flex-1 overflow-y-auto py-3 space-y-2">
          {visitedGroups.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted">
              未有已儲存的旅行紀錄
            </div>
          ) : (
            visitedGroups.map((g) => {
              const isActive = g.groupId === activeGroupId;
              return (
                <button
                  key={g.groupId}
                  onClick={() => {
                    onSelectGroup(g.groupId);
                    onClose();
                  }}
                  className={`w-full text-left p-3 rounded-card flex items-center justify-between transition-colors ${
                    isActive
                      ? "bg-primary-light border border-primary/30 text-foreground font-semibold"
                      : "hover:bg-muted/10 text-foreground"
                  }`}
                >
                  <span className="truncate">{g.name}</span>
                  {isActive && <Check className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* 底部操作按鈕 */}
        <div className="pt-4 border-t border-border/60 space-y-2">
          <button
            onClick={() => {
              onClose();
              onOpenCreateModal();
            }}
            className="w-full py-2.5 px-4 bg-primary text-white rounded-btn text-sm font-medium flex items-center justify-center gap-2 shadow-sm hover:bg-primary-hover active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" /> 建立新旅行
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenJoinModal();
            }}
            className="w-full py-2.5 px-4 bg-background border border-border text-foreground rounded-btn text-sm font-medium flex items-center justify-center gap-2 hover:bg-muted/10 transition-colors"
          >
            <LogIn className="w-4 h-4" /> 輸入邀請碼加入
          </button>
        </div>
      </div>
    </div>
  );
}