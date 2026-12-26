import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTokens(amount: number): string {
  return new Intl.NumberFormat("zh-TW").format(amount);
}

export function formatCurrencyTWD(amount: number): string {
  return `NT$ ${new Intl.NumberFormat("zh-TW").format(amount)}`;
}
