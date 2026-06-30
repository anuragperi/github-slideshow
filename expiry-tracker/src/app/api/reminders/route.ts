import { NextResponse } from "next/server";
import { ItemStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureDefaults } from "@/lib/seed";
import {
  formatDaysUntil,
  getRiskScore,
  parseRemindDays,
  shouldRemindToday,
} from "@/lib/items";
import { getCategoryLabel } from "@/lib/categories";

export async function GET() {
  await ensureDefaults();

  const [settings, rules, items] = await Promise.all([
    prisma.appSettings.findUnique({ where: { id: "default" } }),
    prisma.notificationRule.findMany(),
    prisma.item.findMany({
      where: { status: ItemStatus.ACTIVE },
      orderBy: { expiryDate: "asc" },
    }),
  ]);

  const reminders = items
    .map((item) => {
      const rule = rules.find((entry) => entry.category === item.category);
      if (!rule?.enabled || !settings?.notificationsEnabled) return null;

      const remindDays = parseRemindDays(rule.remindDaysBefore);
      if (!shouldRemindToday(item.expiryDate, remindDays)) return null;

      return {
        id: item.id,
        name: item.name,
        category: item.category,
        categoryLabel: getCategoryLabel(item.category),
        expiryDate: item.expiryDate,
        message: `${item.name} (${getCategoryLabel(item.category)}) — ${formatDaysUntil(item.expiryDate)}`,
        riskScore: getRiskScore(item),
        price: item.price,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b!.riskScore ?? 0) - (a!.riskScore ?? 0));

  return NextResponse.json({
    count: reminders.length,
    reminders,
    checkedAt: new Date().toISOString(),
  });
}

export async function POST() {
  const result = await GET();
  const data = await result.json();

  return NextResponse.json({
    ...data,
    note: "Connect this endpoint to a daily cron job and web push service for live notifications.",
  });
}
