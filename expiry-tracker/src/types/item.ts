export type ItemCategory =
  | "GROCERY"
  | "COSMETIC"
  | "MEDICINE"
  | "COUPON"
  | "OTHER";

export type ItemStatusType = "ACTIVE" | "FINISHED" | "EXPIRED";

export type ItemRecord = {
  id: string;
  category: ItemCategory;
  name: string;
  expiryDate: string;
  bestBeforeDate: string | null;
  price: number | null;
  quantity: number | null;
  quantityUnit: string | null;
  status: ItemStatusType;
  photoUrl: string | null;
  createdAt: string;
  finishedAt: string | null;
};
