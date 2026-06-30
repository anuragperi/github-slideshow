import { Category } from "@prisma/client";

export const CATEGORY_CONFIG: Record<
  Category,
  {
    label: string;
    emoji: string;
    defaultRemindDays: number[];
    description: string;
  }
> = {
  GROCERY: {
    label: "Grocery",
    emoji: "🛒",
    defaultRemindDays: [7, 3, 1],
    description: "Food and perishables",
  },
  COSMETIC: {
    label: "Cosmetic",
    emoji: "💄",
    defaultRemindDays: [30, 14, 7],
    description: "Skincare, makeup, toiletries",
  },
  MEDICINE: {
    label: "Medicine",
    emoji: "💊",
    defaultRemindDays: [90, 30, 14, 7, 3, 1],
    description: "Prescriptions and OTC meds",
  },
  COUPON: {
    label: "Coupon",
    emoji: "🎟️",
    defaultRemindDays: [14, 7, 3, 1],
    description: "Vouchers and offers",
  },
  OTHER: {
    label: "Other",
    emoji: "📦",
    defaultRemindDays: [14, 7, 3],
    description: "Anything else with an expiry",
  },
};

export const CATEGORIES = Object.keys(CATEGORY_CONFIG) as Category[];

export function getCategoryLabel(category: Category): string {
  return CATEGORY_CONFIG[category].label;
}

export function getCategoryEmoji(category: Category): string {
  return CATEGORY_CONFIG[category].emoji;
}
