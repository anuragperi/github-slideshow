import { differenceInDays, startOfDay } from "date-fns";
import { Category, Item, ItemStatus } from "@prisma/client";

export type Urgency = "expired" | "critical" | "warning" | "ok";

export function getDaysUntilExpiry(expiryDate: Date): number {
  return differenceInDays(startOfDay(expiryDate), startOfDay(new Date()));
}

export function getUrgency(expiryDate: Date, status: ItemStatus): Urgency {
  if (status === ItemStatus.EXPIRED) return "expired";

  const days = getDaysUntilExpiry(expiryDate);
  if (days < 0) return "expired";
  if (days <= 3) return "critical";
  if (days <= 14) return "warning";
  return "ok";
}

export function getRiskScore(item: Item): number {
  const days = Math.max(getDaysUntilExpiry(item.expiryDate), 1);
  const price = item.price ?? 0;
  const quantity = item.quantity ?? 1;
  return (price * quantity) / days;
}

export function formatDaysUntil(expiryDate: Date): string {
  const days = getDaysUntilExpiry(expiryDate);
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
}

export function parseRemindDays(value: string): number[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((day): day is number => typeof day === "number" && day > 0);
  } catch {
    return [];
  }
}

export function serializeRemindDays(days: number[]): string {
  return JSON.stringify([...new Set(days)].sort((a, b) => b - a));
}

export function shouldRemindToday(
  expiryDate: Date,
  remindDays: number[],
  today = startOfDay(new Date())
): boolean {
  const daysLeft = differenceInDays(startOfDay(expiryDate), today);
  return remindDays.includes(daysLeft);
}

export function getDefaultRemindDays(category: Category): number[] {
  const defaults: Record<Category, number[]> = {
    GROCERY: [7, 3, 1],
    COSMETIC: [30, 14, 7],
    MEDICINE: [90, 30, 14, 7, 3, 1],
    COUPON: [14, 7, 3, 1],
    OTHER: [14, 7, 3],
  };
  return defaults[category];
}
