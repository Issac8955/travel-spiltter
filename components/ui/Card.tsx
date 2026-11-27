import React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Card({ children, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-card rounded-card p-4 shadow-soft border border-border/40 transition-all",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}