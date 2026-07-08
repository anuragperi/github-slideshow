import { NextRequest, NextResponse } from "next/server";
import { Category } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureDefaults } from "@/lib/seed";
import { parseRemindDays, serializeRemindDays } from "@/lib/items";
import { CATEGORY_CONFIG } from "@/lib/categories";

export async function GET() {
  await ensureDefaults();

  const [settings, rules] = await Promise.all([
    prisma.appSettings.findUnique({ where: { id: "default" } }),
    prisma.notificationRule.findMany({ orderBy: { category: "asc" } }),
  ]);

  const rulesWithDefaults = Object.values(Category).map((category) => {
    const rule = rules.find((entry) => entry.category === category);
    const defaults = CATEGORY_CONFIG[category].defaultRemindDays;

    return {
      category,
      label: CATEGORY_CONFIG[category].label,
      emoji: CATEGORY_CONFIG[category].emoji,
      enabled: rule?.enabled ?? true,
      remindDaysBefore: rule
        ? parseRemindDays(rule.remindDaysBefore)
        : defaults,
      defaultRemindDays: defaults,
    };
  });

  return NextResponse.json({
    settings: settings ?? {
      id: "default",
      notificationsEnabled: true,
      notifyHour: 8,
    },
    rules: rulesWithDefaults,
  });
}

export async function PATCH(request: NextRequest) {
  await ensureDefaults();
  const body = await request.json();

  if (body.settings) {
    const { notificationsEnabled, notifyHour } = body.settings;
    await prisma.appSettings.update({
      where: { id: "default" },
      data: {
        ...(typeof notificationsEnabled === "boolean" && { notificationsEnabled }),
        ...(typeof notifyHour === "number" && { notifyHour }),
      },
    });
  }

  if (Array.isArray(body.rules)) {
    for (const rule of body.rules) {
      if (!Object.values(Category).includes(rule.category)) continue;

      const days = Array.isArray(rule.remindDaysBefore)
        ? rule.remindDaysBefore.filter((day: unknown) => typeof day === "number" && day > 0)
        : [];

      await prisma.notificationRule.upsert({
        where: { category: rule.category },
        update: {
          enabled: rule.enabled ?? true,
          remindDaysBefore: serializeRemindDays(days),
        },
        create: {
          category: rule.category,
          enabled: rule.enabled ?? true,
          remindDaysBefore: serializeRemindDays(days),
        },
      });
    }
  }

  return GET();
}
