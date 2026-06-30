import { Category } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getDefaultRemindDays, serializeRemindDays } from "@/lib/items";

export async function ensureDefaults() {
  await prisma.appSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      notificationsEnabled: true,
      notifyHour: 8,
    },
  });

  for (const category of Object.values(Category)) {
    await prisma.notificationRule.upsert({
      where: { category },
      update: {},
      create: {
        category,
        remindDaysBefore: serializeRemindDays(getDefaultRemindDays(category)),
        enabled: true,
      },
    });
  }
}
