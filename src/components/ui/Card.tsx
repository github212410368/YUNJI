import * as React from "react";
import { cn } from "@/lib/utils";

export type CardVariant =
  | "default"
  | "elevated"
  | "glass"
  | "highlight-lime"
  | "highlight-orange";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const variantClasses: Record<CardVariant, string> = {
  default: "bg-white border border-border-subtle shadow-card",
  elevated: "bg-bg-secondary border border-border-subtle",
  glass: "bg-white/90 backdrop-blur-xl border border-border-subtle shadow-card",
  "highlight-lime": "bg-[#F7F8FA] border border-[#E4E4E7] shadow-card",
  "highlight-orange": "bg-[#FFF8F5] border border-[#FF5500]/20 shadow-card",
};

const paddingClasses = {
  none: "p-0",
  sm: "p-3.5",
  md: "p-4",
  lg: "p-5",
};

export function Card({
  className,
  variant = "default",
  interactive = false,
  padding = "md",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl transition-all duration-200",
        variantClasses[variant],
        paddingClasses[padding],
        interactive &&
          "cursor-pointer hover:border-[#D4D4D8] hover:shadow-md active:scale-[0.99]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-start justify-between gap-3 mb-3", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "text-base font-bold tracking-tight text-text-primary",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs text-text-secondary leading-relaxed", className)}
      {...props}
    />
  );
}
