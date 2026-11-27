"use client";

import { useState, useEffect } from "react";

export interface VisitedGroup {
  groupId: string;
  name: string;
  lastVisitedAt: number;
}

export function useGroupStorage() {
  const [visitedGroups, setVisitedGroups] = useState<VisitedGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedGroups = localStorage.getItem("visitedGroups");
      const storedActiveGroup = localStorage.getItem("activeGroupId");
      const storedActiveMember = localStorage.getItem("activeMemberId");

      if (storedGroups) {
        setVisitedGroups(JSON.parse(storedGroups));
      }
      if (storedActiveGroup) {
        setActiveGroupId(storedActiveGroup);
      }
      if (storedActiveMember) {
        setActiveMemberId(storedActiveMember);
      }
    } catch (e) {
      console.error("讀取 LocalStorage 失敗", e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveGroup = (group: { _id: string; name: string }, memberId?: string) => {
    setVisitedGroups((prev) => {
      const filtered = prev.filter((g) => g.groupId !== group._id);
      const updated = [
        { groupId: group._id, name: group.name, lastVisitedAt: Date.now() },
        ...filtered,
      ];
      localStorage.setItem("visitedGroups", JSON.stringify(updated));
      return updated;
    });

    setActiveGroupId(group._id);
    localStorage.setItem("activeGroupId", group._id);

    if (memberId) {
      setActiveMemberId(memberId);
      localStorage.setItem("activeMemberId", memberId);
    }
  };

  const switchGroup = (groupId: string) => {
    setActiveGroupId(groupId);
    localStorage.setItem("activeGroupId", groupId);
  };

  const switchMember = (memberId: string) => {
    setActiveMemberId(memberId);
    localStorage.setItem("activeMemberId", memberId);
  };

  // 新增：從本地清單移除已刪除嘅旅行，並自動切換至下一個旅行（或清空）
  const removeGroup = (groupId: string) => {
    const updated = visitedGroups.filter((g) => g.groupId !== groupId);
    setVisitedGroups(updated);
    localStorage.setItem("visitedGroups", JSON.stringify(updated));

    if (activeGroupId === groupId) {
      const nextGroupId = updated.length > 0 ? updated[0].groupId : null;
      setActiveGroupId(nextGroupId);
      if (nextGroupId) {
        localStorage.setItem("activeGroupId", nextGroupId);
      } else {
        localStorage.removeItem("activeGroupId");
      }
      setActiveMemberId(null);
      localStorage.removeItem("activeMemberId");
    }
  };

  return {
    visitedGroups,
    activeGroupId,
    activeMemberId,
    isLoaded,
    saveGroup,
    switchGroup,
    switchMember,
    removeGroup,
  };
}