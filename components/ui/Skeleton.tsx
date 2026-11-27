import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-card bg-muted/20", className)}
      {...props}
    />
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* 身分卡片骨架 */}
      <div className="p-4 bg-card rounded-card shadow-soft border border-border/40 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Skeleton className="w-11 h-11 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="w-16 h-3" />
            <Skeleton className="w-24 h-4" />
          </div>
        </div>
        <div className="flex -space-x-2">
          <Skeleton className="w-8 h-8 rounded-full" />
          <Skeleton className="w-8 h-8 rounded-full" />
        </div>
      </div>

      {/* 直條圖骨架 */}
      <div className="p-4 bg-card rounded-card shadow-soft border border-border/40 space-y-3">
        <Skeleton className="w-28 h-4" />
        <div className="flex justify-between items-end pt-4">
          <div className="space-y-2">
            <Skeleton className="w-28 h-6" />
            <Skeleton className="w-16 h-3" />
          </div>
          <div className="flex items-end gap-2">
            <Skeleton className="w-4 h-12" />
            <Skeleton className="w-4 h-16" />
            <Skeleton className="w-4 h-20" />
            <Skeleton className="w-4 h-10" />
          </div>
        </div>
      </div>

      {/* 結餘與債務骨架 */}
      <Skeleton className="w-full h-24" />
      <Skeleton className="w-full h-32" />
    </div>
  );
}