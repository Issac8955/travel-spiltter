"use client";

import React, { useState } from "react";
import { X, UserPlus, Check } from "lucide-react";
import { IMember } from "@/types";

interface MemberSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: IMember[];
  activeMemberId: string | null;
  onSelectMember: (memberId: string) => void;
  groupId: string;
  onMemberAdded: () => void;
}

export function MemberSelectModal({
  isOpen,
  onClose,
  members,
  activeMemberId,
  onSelectMember,
  groupId,
  onMemberAdded,
}: MemberSelectModalProps) {
  const [showAddInput, setShowAddInput] = useState(false);
  const [newName, setNewName] = useState("");
  const [newAvatar, setNewAvatar] = useState("🦊");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), avatar: newAvatar }),
      });
      const data = await res.json();
      if (data.success) {
        setNewName("");
        setShowAddInput(false);
        onMemberAdded();
      } else {
        alert(data.error || "新增失敗");
      }
    } catch (err) {
      alert("連線失敗");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-card rounded-card p-5 shadow-xl z-10 border border-border">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-base text-foreground">切換當前視角成員</h3>
          <button onClick={onClose} className="p-1 text-muted hover:bg-muted/10 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto py-1">
          {members.map((m: any) => {
            const isSelected = (m._id || m.id) === activeMemberId;
            return (
              <button
                key={m._id || m.id}
                onClick={() => {
                  onSelectMember(m._id || m.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-btn transition-colors ${
                  isSelected ? "bg-primary-light border border-primary/40 font-semibold" : "hover:bg-muted/10"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{m.avatar}</span>
                  <span className="text-sm text-foreground">{m.name}</span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-primary" />}
              </button>
            );
          })}
        </div>

        {/* 快速新增旅伴 */}
        {!showAddInput ? (
          <button
            onClick={() => setShowAddInput(true)}
            className="w-full mt-3 py-2 text-xs font-semibold text-primary border border-primary/30 rounded-btn flex items-center justify-center gap-1.5 hover:bg-primary-light transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" /> 加入新旅伴
          </button>
        ) : (
          <form onSubmit={handleAddMember} className="mt-3 pt-3 border-t border-border flex gap-2">
            <input
              type="text"
              value={newAvatar}
              onChange={(e) => setNewAvatar(e.target.value)}
              className="w-10 text-center border border-border rounded-btn text-lg"
              maxLength={2}
            />
            <input
              type="text"
              placeholder="旅伴名稱"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs border border-border rounded-btn focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-btn disabled:opacity-50"
            >
              確定
            </button>
          </form>
        )}
      </div>
    </div>
  );
}