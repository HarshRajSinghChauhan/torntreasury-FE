import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "$0";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(num);
}

export function formatCompactCurrency(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "$0";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "$0";
  
  if (Math.abs(num) >= 1_000_000_000) {
    return `$${(num / 1_000_000_000).toFixed(2)}B`;
  }
  if (Math.abs(num) >= 1_000_000) {
    return `$${(num / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `$${(num / 1_000).toFixed(1)}k`;
  }
  return `$${num.toLocaleString()}`;
}

export function formatTornTimestamp(unixSec: number | string): { tct: string; local: string } {
  const sec = typeof unixSec === "string" ? parseInt(unixSec, 10) : unixSec;
  if (!sec || isNaN(sec)) return { tct: "N/A", local: "N/A" };
  const date = new Date(sec * 1000);

  // Torn City Time is UTC
  const tct = date.toISOString().replace("T", " ").substring(0, 19) + " TCT";
  const local = date.toLocaleString();

  return { tct, local };
}
