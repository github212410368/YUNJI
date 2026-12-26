import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "lime"
  | "orange"
  | "cyan"
  | "success"
  | "warning"
  | "danger"
  | "outline";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-[#F3F4F6] text-[#3F3F46] border border-transparent",
  lime: "bg-[#111111] text-white border border-[#111111]",
  orange: "bg-[#FFF1EB] text-[#E04800] border border-[#FF5500]/20",
  cyan: "bg-[#F4F4F5] text-[#27272A] border border-[#E4E4E7]",
  success: "bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]",
  warning: "bg-[#FEF9C3] text-[#A16207] border border-[#FDE047]",
  danger: "bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]",
  outline: "bg-white text-[#52525B] border border-[#E4E4E7]",
};

const dotClasses: Record<BadgeVariant, string> = {
  default: "bg-[#71717A]",
  lime: "bg-white",
  orange: "bg-[#FF5500]",
  cyan: "bg-[#111111]",
  success: "bg-[#16A34A]",
  warning: "bg-[#CA8A04]",
  danger: "bg-[#DC2626]",
  outline: "bg-[#71717A]",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px] leading-4",
  md: "px-2.5 py-1 text-xs leading-4",
};

export function Badge({
  className,
  variant = "default",
  size = "sm",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium tracking-wide whitespace-nowrap",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])}
        />
      )}
      {children}
    </span>
  );
}
