"use client";

import React, { useState, useEffect } from "react";
import { Menu, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { OverviewSkeleton } from "@/components/ui/Skeleton";
import { BottomNav } from "@/components/BottomNav";
import { SideDrawer } from "@/components/SideDrawer";
import { CreateGroupModal, JoinGroupModal } from "@/components/GroupModals";
import { MemberSelectModal } from "@/components/MemberSelectModal";
import { SpendingChartCard } from "@/components/overview/SpendingChartCard";
import { BalanceCard } from "@/components/overview/BalanceCard";
import { DebtCard } from "@/components/overview/DebtCard";
import { ManagementCard } from "@/components/overview/ManagementCard";
import { AddExpenseSheet } from "@/components/expense/AddExpenseSheet";
import { ExpenseListView } from "@/components/expense/ExpenseListView";
import { useGroupStorage } from "@/lib/useLocalStorage";
import { IGroup, IExpense } from "@/types";
import { SimplifiedTransaction, formatMoney } from "@/lib/settlement";
import { getLocalDateString } from "@/lib/utils";

export default function Home() {
  const [currentTab, setCurrentTab] = useState("overview");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  const [currentGroup, setCurrentGroup] = useState<IGroup | null>(null);
  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [loading, setLoading] = useState(true);

  // 統計與結餘資料
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [settlementData, setSettlementData] = useState<{
    transactions: SimplifiedTransaction[];
    summaryText: string;
  }>({ transactions: [], summaryText: "" });
  const [dailyStats, setDailyStats] = useState<any[]>([]);
  const [isMyExpense, setIsMyExpense] = useState(false);

  const {
    visitedGroups,
    activeGroupId,
    activeMemberId,
    isLoaded,
    saveGroup,
    switchGroup,
    switchMember,
    removeGroup,
  } = useGroupStorage();

  // 載入旅行基本資料
  const fetchGroupData = async (groupId: string) => {
    try {
      const res = await fetch(`/api/groups/${groupId}`);
      const data = await res.json();
      if (data.success) {
        setCurrentGroup(data.data);
      } else {
        // 如果該旅行已被其他人刪除，自動從本地清單移除
        if (res.status === 404) {
          removeGroup(groupId);
        }
      }
    } catch (err) {
      console.error("載入旅行失敗", err);
    }
  };

  // 載入支出清單
  const fetchExpenses = async (groupId: string) => {
    try {
      const res = await fetch(`/api/groups/${groupId}/expenses`);
      const data = await res.json();
      if (data.success) {
        setExpenses(data.data);
      }
    } catch (err) {
      console.error("載入支出清單失敗", err);
    }
  };

  // 載入結餘、化簡債務與每日花費
  const fetchOverviewDetails = async (groupId: string, memberId?: string | null) => {
    try {
      const balRes = await fetch(`/api/groups/${groupId}/balances`);
      const balData = await balRes.json();
      if (balData.success) {
        setBalances(balData.data.balances);
      }

      const setRes = await fetch(`/api/groups/${groupId}/settlements`);
      const setData = await setRes.json();
      if (setData.success) {
        setSettlementData(setData.data);
      }

      const queryParam = isMyExpense && memberId ? `?memberId=${memberId}` : "";
      const statsRes = await fetch(`/api/groups/${groupId}/daily-stats${queryParam}`);
      const statsData = await statsRes.json();
      if (statsData.success) {
        setDailyStats(statsData.data);
      }
    } catch (err) {
      console.error("載入數據錯誤", err);
    }
  };

  // 刷新全域資料
  const refreshAllData = () => {
    const gId = currentGroup?._id?.toString();
    if (gId) {
      fetchGroupData(gId);
      fetchExpenses(gId);
      fetchOverviewDetails(gId, activeMemberId);
    }
  };

  // 初始載入或切換旅行
  useEffect(() => {
    if (!isLoaded) return;
    if (activeGroupId) {
      setLoading(true);
      Promise.all([
        fetchGroupData(activeGroupId),
        fetchExpenses(activeGroupId),
      ]).finally(() => setLoading(false));
    } else {
      setCurrentGroup(null);
      setExpenses([]);
      setBalances({});
      setSettlementData({ transactions: [], summaryText: "" });
      setDailyStats([]);
      setLoading(false);
    }
  }, [isLoaded, activeGroupId]);

  // 當旅行、成員視角或花費切換模式變更時更新圖表與結餘
  useEffect(() => {
    const groupId = currentGroup?._id?.toString();
    if (groupId) {
      fetchOverviewDetails(groupId, activeMemberId);
    }
  }, [currentGroup?._id, activeMemberId, isMyExpense]);

  // 當前成員視角
  const currentMember =
    currentGroup?.members.find((m: any) => (m._id || m.id) === activeMemberId) ||
    currentGroup?.members[0] ||
    null;

  // 刪除單筆支出 (Soft Delete)
  const handleDeleteExpense = async (expenseId: string) => {
    const gId = currentGroup?._id?.toString();
    if (!gId) return;
    try {
      const res = await fetch(`/api/groups/${gId}/expenses/${expenseId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        refreshAllData();
      } else {
        alert(data.error || "刪除失敗");
      }
    } catch (err) {
      alert("操作失敗");
    }
  };

  // 刪除整個旅行 (Soft Delete)
  const handleDeleteGroup = async () => {
    const gId = currentGroup?._id?.toString();
    if (!gId || !currentGroup) return;

    const confirmDelete = confirm(
      `確定要刪除整個旅行「${currentGroup.name}」嗎？\n刪除後將無法從邀請碼或清單中存取。`
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/groups/${gId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        const deletedName = currentGroup.name;
        removeGroup(gId);
        setCurrentTab("overview");
        alert(`已刪除旅行「${deletedName}」`);
      } else {
        alert(data.error || "刪除旅行失敗");
      }
    } catch (err) {
      alert("操作失敗，請稍後再試");
    }
  };

  // 還款結清 (Settle Up)
  const handleSettleUp = async (transaction: SimplifiedTransaction) => {
    const gId = currentGroup?._id?.toString();
    if (!gId || !currentGroup) return;
    const confirmSettle = confirm("確定標記此款項為已還款？");
    if (!confirmSettle) return;

    try {
      const todayStr = getLocalDateString();
      const res = await fetch(`/api/groups/${gId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "SETTLEMENT",
          title: "還款結清",
          expenseDate: todayStr,
          amount: {
            amountMinor: transaction.amountMinor,
            currency: currentGroup.baseCurrency,
          },
          exchangeRate: 1,
          payerId: transaction.from,
          splitMethod: "CUSTOM",
          customSplits: [
            {
              memberId: transaction.to,
              amountMinor: transaction.amountMinor,
            },
          ],
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert("已成功標記還款！");
        refreshAllData();
      } else {
        alert(data.error || "還款失敗");
      }
    } catch (err) {
      alert("操作失敗");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground pb-24">
      {/* 1. 頂部導航列 (Header) */}
      <header className="px-5 pt-4 pb-2 safe-top flex items-center justify-between">
        <button
          onClick={() => setIsDrawerOpen(true)}
          className="p-2 -ml-2 rounded-full text-foreground hover:bg-muted/10 transition-colors"
          aria-label="打開選單"
        >
          <Menu className="w-6 h-6 stroke-[2.2]" />
        </button>
        {currentGroup && (
          <div className="text-xs bg-muted/10 px-2.5 py-1 rounded-full text-muted font-medium">
            邀請碼：<span className="font-mono font-bold text-foreground">{currentGroup.inviteCode}</span>
          </div>
        )}
      </header>

      {/* 2. 頁面標題區 */}
      <section className="px-5 pt-1">
        <div className="text-xs text-muted font-medium">
          {currentGroup ? currentGroup.name : "尚未選擇旅行"}
        </div>
        <h1 className="text-2xl font-bold mt-0.5 text-foreground">
          {currentTab === "overview" && "總覽"}
          {currentTab === "expenses" && "支出清單"}
          {currentTab === "settlement" && "結餘與還款"}
          {currentTab === "settings" && "旅行設定"}
        </h1>
      </section>

      {/* 3. 主內容區 */}
      <main className="flex-1 px-5 mt-4 space-y-4">
        {loading ? (
          <OverviewSkeleton />
        ) : !currentGroup ? (
          /* 空狀態引導 */
          <Card className="text-center py-10 space-y-4 border-dashed border-2">
            <div className="text-4xl">✈️</div>
            <div>
              <h3 className="font-bold text-lg">歡迎使用旅行分賬 App</h3>
              <p className="text-xs text-muted mt-1">建立新旅行或輸入邀請碼加入朋友的旅行團</p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-btn shadow-sm hover:bg-primary-hover active:scale-95 transition-all"
              >
                建立新旅行
              </button>
              <button
                onClick={() => setIsJoinOpen(true)}
                className="px-4 py-2 bg-card border border-border text-sm font-medium rounded-btn hover:bg-muted/10 transition-colors"
              >
                輸入邀請碼
              </button>
            </div>
          </Card>
        ) : (
          <>
            {/* 分頁 1: 總覽 */}
            {currentTab === "overview" && (
              <>
                <Card
                  onClick={() => setIsMemberModalOpen(true)}
                  className="flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-primary-light flex items-center justify-center text-xl shadow-inner">
                      {currentMember?.avatar || "👤"}
                    </div>
                    <div>
                      <div className="text-[11px] text-muted flex items-center gap-1">
                        當前視角 (點擊切換)
                      </div>
                      <div className="font-bold text-base text-foreground">
                        {currentMember?.name || "未指定"}
                      </div>
                    </div>
                  </div>

                  <div className="flex -space-x-2 overflow-hidden items-center">
                    {currentGroup.members.slice(0, 4).map((m: any, idx: number) => (
                      <div
                        key={m._id || idx}
                        className="inline-block w-8 h-8 rounded-full ring-2 ring-card bg-muted/20 flex items-center justify-center text-sm shadow-sm"
                        title={m.name}
                      >
                        {m.avatar}
                      </div>
                    ))}
                    {currentGroup.members.length > 4 && (
                      <div className="w-7 h-7 rounded-full bg-muted/20 ring-2 ring-card flex items-center justify-center text-[10px] font-bold text-muted">
                        +{currentGroup.members.length - 4}
                      </div>
                    )}
                  </div>
                </Card>

                <SpendingChartCard
                  stats={dailyStats}
                  currency={currentGroup.baseCurrency}
                  isMyExpense={isMyExpense}
                  onToggleExpenseType={(isMy) => setIsMyExpense(isMy)}
                />

                <BalanceCard
                  member={currentMember}
                  balanceMinor={
                    currentMember?._id ? balances[currentMember._id.toString()] || 0 : 0
                  }
                  currency={currentGroup.baseCurrency}
                  onViewAll={() => setCurrentTab("settlement")}
                />

                <DebtCard
                  transactions={settlementData.transactions}
                  members={currentGroup.members}
                  currency={currentGroup.baseCurrency}
                  summaryText={settlementData.summaryText}
                  onSettleUp={handleSettleUp}
                  onViewAll={() => setCurrentTab("settlement")}
                />

                <ManagementCard
                  group={currentGroup}
                  onOpenSettings={() => setCurrentTab("settings")}
                  onOpenMembers={() => setIsMemberModalOpen(true)}
                />
              </>
            )}

            {/* 分頁 2: 支出清單 */}
            {currentTab === "expenses" && (
              <ExpenseListView
                expenses={expenses}
                members={currentGroup.members}
                baseCurrency={currentGroup.baseCurrency}
                onDeleteExpense={handleDeleteExpense}
              />
            )}

            {/* 分頁 3: 結餘與還款詳情 */}
            {currentTab === "settlement" && (
              <div className="space-y-4">
                <DebtCard
                  transactions={settlementData.transactions}
                  members={currentGroup.members}
                  currency={currentGroup.baseCurrency}
                  summaryText={settlementData.summaryText}
                  onSettleUp={handleSettleUp}
                  onViewAll={() => {}}
                />

                <Card className="space-y-3">
                  <div className="font-bold text-sm text-foreground">所有成員淨結餘</div>
                  <div className="space-y-2">
                    {currentGroup.members.map((m: any) => {
                      const bal = balances[m._id?.toString() || ""] || 0;
                      return (
                        <div
                          key={m._id}
                          className="flex items-center justify-between p-2 rounded-btn bg-background/50 border border-border/40"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{m.avatar}</span>
                            <span className="text-xs font-semibold">{m.name}</span>
                          </div>
                          <span
                            className={`text-xs font-bold font-mono ${
                              bal > 0 ? "text-income" : bal < 0 ? "text-expense" : "text-muted"
                            }`}
                          >
                            {bal > 0 && "+"}
                            {formatMoney(bal, currentGroup.baseCurrency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            )}

            {/* 分頁 4: 旅行設定 */}
            {currentTab === "settings" && (
              <div className="space-y-4">
                <Card className="space-y-4">
                  <div className="font-bold text-sm text-foreground">旅行資訊</div>
                  <div className="text-xs space-y-2 text-muted">
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span>旅行名稱</span>
                      <span className="font-semibold text-foreground">{currentGroup.name}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span>基準結算貨幣</span>
                      <span className="font-semibold text-foreground">{currentGroup.baseCurrency}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span>旅行邀請碼</span>
                      <span className="font-mono font-bold text-foreground">{currentGroup.inviteCode}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>旅伴人數</span>
                      <span className="font-semibold text-foreground">{currentGroup.members.length} 人</span>
                    </div>
                  </div>
                </Card>

                {/* 刪除整個旅行區塊 */}
                <Card className="space-y-3 border-expense/20">
                  <div className="font-bold text-sm text-expense">危險操作</div>
                  <p className="text-xs text-muted leading-relaxed">
                    刪除後，此旅行將會從你的清單中移除，其他人亦無法再透過邀請碼加入。
                  </p>
                  <button
                    onClick={handleDeleteGroup}
                    className="w-full py-2.5 px-4 bg-expense/10 hover:bg-expense/20 text-expense font-bold rounded-btn text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                    刪除整個旅行
                  </button>
                </Card>
              </div>
            )}
          </>
        )}
      </main>

      {/* 4. 底部 5 區塊導航列 */}
      <BottomNav
        currentTab={currentTab}
        onTabChange={(tab) => setCurrentTab(tab)}
        onOpenAddExpense={() => {
          if (!currentGroup) {
            setIsCreateOpen(true);
          } else {
            setIsAddExpenseOpen(true);
          }
        }}
      />

      {/* 5. 側邊抽屜 */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        visitedGroups={visitedGroups}
        activeGroupId={activeGroupId}
        onSelectGroup={(id) => {
          switchGroup(id);
          fetchGroupData(id);
          fetchExpenses(id);
        }}
        onOpenCreateModal={() => setIsCreateOpen(true)}
        onOpenJoinModal={() => setIsJoinOpen(true)}
      />

      {/* 6. 彈窗與 Bottom Sheet 群 */}
      <CreateGroupModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(group, memberId) => {
          saveGroup(group, memberId);
          setCurrentGroup(group);
          refreshAllData();
        }}
      />

      <JoinGroupModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoined={(data, memberId) => {
          saveGroup({ _id: data.groupId, name: data.name }, memberId);
          fetchGroupData(data.groupId);
          fetchExpenses(data.groupId);
        }}
      />

      {currentGroup && (
        <>
          <MemberSelectModal
            isOpen={isMemberModalOpen}
            onClose={() => setIsMemberModalOpen(false)}
            members={currentGroup.members}
            activeMemberId={activeMemberId}
            onSelectMember={(id) => switchMember(id)}
            groupId={currentGroup._id?.toString() || ""}
            onMemberAdded={refreshAllData}
          />

          <AddExpenseSheet
            isOpen={isAddExpenseOpen}
            onClose={() => setIsAddExpenseOpen(false)}
            group={currentGroup}
            activeMemberId={activeMemberId}
            onExpenseAdded={refreshAllData}
          />
        </>
      )}
    </div>
  );
}