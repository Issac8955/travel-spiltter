"use client";

import React, { useState } from "react";
import { X, ArrowLeft, UserPlus } from "lucide-react";
import { SupportedCurrency, IMember } from "@/types";

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (group: any, memberId: string) => void;
}

export function CreateGroupModal({ isOpen, onClose, onCreated }: CreateGroupModalProps) {
  const [name, setName] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [creatorAvatar, setCreatorAvatar] = useState("👤");
  const [baseCurrency, setBaseCurrency] = useState<SupportedCurrency>("HKD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("請輸入旅行名稱");
      return;
    }
    if (!creatorName.trim()) {
      setError("請輸入你的暱稱");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          creatorName: creatorName.trim(),
          creatorAvatar: creatorAvatar.trim() || "👤",
          baseCurrency,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const createdGroup = data.data;
      const creatorMemberId = createdGroup.members[0]._id;
      onCreated(createdGroup, creatorMemberId);
      onClose();
    } catch (err: any) {
      setError(err.message || "建立失敗");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-card rounded-card p-6 shadow-xl z-10 border border-border">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">建立新旅行</h3>
          <button onClick={onClose} className="p-1 text-muted hover:bg-muted/10 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="text-expense text-xs mb-3">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted">旅行名稱</label>
            <input
              type="text"
              placeholder="例如：日本之旅、首爾五天四夜"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted">你的暱稱與頭像</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={creatorAvatar}
                onChange={(e) => setCreatorAvatar(e.target.value)}
                className="w-12 text-center text-xl border border-border rounded-btn"
                maxLength={2}
              />
              <input
                type="text"
                placeholder="例如：Alex、小明"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="flex-1 px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted">結算基準貨幣</label>
            <select
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as SupportedCurrency)}
              className="w-full mt-1 px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
            >
              <option value="HKD">港幣 (HKD)</option>
              <option value="JPY">日圓 (JPY)</option>
              <option value="KRW">韓圜 (KRW)</option>
              <option value="NTD">台幣 (NTD)</option>
              <option value="USD">美元 (USD)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-primary text-white font-bold rounded-btn shadow-md hover:bg-primary-hover active:scale-95 disabled:opacity-50 transition-all"
          >
            {loading ? "建立中..." : "開始旅行記帳"}
          </button>
        </form>
      </div>
    </div>
  );
}

interface JoinGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoined: (groupData: { groupId: string; name: string }, memberId?: string) => void;
}

export function JoinGroupModal({ isOpen, onClose, onJoined }: JoinGroupModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [inviteCode, setInviteCode] = useState("");
  const [foundGroup, setFoundGroup] = useState<{
    groupId: string;
    name: string;
    members: IMember[];
  } | null>(null);

  const [newName, setNewName] = useState("");
  const [newAvatar, setNewAvatar] = useState("🧳");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const resetAndClose = () => {
    setStep(1);
    setInviteCode("");
    setFoundGroup(null);
    setNewName("");
    setNewAvatar("🧳");
    setError("");
    onClose();
  };

  // Step 1: 查詢邀請碼
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setError("請輸入邀請碼");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setFoundGroup(data.data);
      setStep(2);
    } catch (err: any) {
      setError(err.message || "找不到該旅行，請檢查邀請碼");
    } finally {
      setLoading(false);
    }
  };

  // Step 2A: 揀選現有成員
  const handleSelectExisting = (memberId: string) => {
    if (!foundGroup) return;
    onJoined({ groupId: foundGroup.groupId, name: foundGroup.name }, memberId);
    resetAndClose();
  };

  // Step 2B: 即場填寫自己個名並加入
  const handleCreateAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foundGroup) return;
    if (!newName.trim()) {
      setError("請輸入你的暱稱");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/groups/${foundGroup.groupId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          avatar: newAvatar.trim() || "🧳",
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const createdMemberId = data.data._id;
      onJoined({ groupId: foundGroup.groupId, name: foundGroup.name }, createdMemberId);
      resetAndClose();
    } catch (err: any) {
      setError(err.message || "新增成員失敗");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={resetAndClose} />
      <div className="relative w-full max-w-sm bg-card rounded-card p-6 shadow-xl z-10 border border-border">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            {step === 2 && (
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="p-1 -ml-1 text-muted hover:bg-muted/10 rounded-full"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h3 className="text-lg font-bold">
              {step === 1 ? "輸入邀請碼加入旅行" : `加入「${foundGroup?.name}」`}
            </h3>
          </div>
          <button onClick={resetAndClose} className="p-1 text-muted hover:bg-muted/10 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="text-expense text-xs mb-3">{error}</div>}

        {step === 1 ? (
          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted">6 位英數邀請碼</label>
              <input
                type="text"
                placeholder="例如：K8M2P4"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="w-full mt-1 px-3 py-2 border border-border rounded-btn text-center text-lg font-mono font-bold tracking-widest focus:outline-none focus:border-primary uppercase"
                maxLength={8}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary text-white font-bold rounded-btn shadow-md hover:bg-primary-hover active:scale-95 disabled:opacity-50 transition-all"
            >
              {loading ? "查詢中..." : "下一步"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* 選項 A：如果自己個名已經喺名單入面 */}
            {foundGroup && foundGroup.members.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-muted mb-2">
                  你係名單入面邊一位？（直接點擊）
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                  {foundGroup.members.map((m: any) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => handleSelectExisting(m._id)}
                      className="flex items-center gap-2 p-2 rounded-btn border border-border/60 hover:bg-primary-light hover:border-primary/40 transition-colors text-left"
                    >
                      <span className="text-lg">{m.avatar}</span>
                      <span className="text-xs font-medium truncate">{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 分隔線 */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border/60" />
              <span className="flex-shrink mx-3 text-[11px] text-muted">或者新增自己</span>
              <div className="flex-grow border-t border-border/60" />
            </div>

            {/* 選項 B：即場輸入自己個名加入 */}
            <form onSubmit={handleCreateAndJoin} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted">你的暱稱與頭像</label>
                <div className="flex gap-2 mt-1">
                  <input
                    type="text"
                    value={newAvatar}
                    onChange={(e) => setNewAvatar(e.target.value)}
                    className="w-12 text-center text-xl border border-border rounded-btn"
                    maxLength={2}
                  />
                  <input
                    type="text"
                    placeholder="輸入你的名字"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 px-3 py-2 border border-border rounded-btn text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-primary text-white font-bold rounded-btn shadow-md hover:bg-primary-hover active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 text-sm"
              >
                <UserPlus className="w-4 h-4" />
                {loading ? "加入中..." : "新增自己並進入旅行"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}