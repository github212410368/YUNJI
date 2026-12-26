import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "lime" | "orange" | "cyan";
  className?: string;
}

const toneClasses = {
  lime: "bg-[#111111]",
  orange: "bg-[#FF5500]",
  cyan: "bg-[#71717A]",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "lime",
  className,
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500 ease-out",
          toneClasses[tone]
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
