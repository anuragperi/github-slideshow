import { NextRequest, NextResponse } from "next/server";
import { Category, ItemStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureDefaults } from "@/lib/seed";
import { getRiskScore } from "@/lib/items";

export async function GET(request: NextRequest) {
  await ensureDefaults();

  const status = request.nextUrl.searchParams.get("status") ?? "ACTIVE";
  const validStatuses = Object.values(ItemStatus);
  const itemStatus = validStatuses.includes(status as ItemStatus)
    ? (status as ItemStatus)
    : ItemStatus.ACTIVE;

  const items = await prisma.item.findMany({
    where: { status: itemStatus },
    orderBy: { expiryDate: "asc" },
  });

  if (itemStatus === ItemStatus.ACTIVE) {
    const sorted = [...items].sort((a, b) => {
      const riskDiff = getRiskScore(b) - getRiskScore(a);
      if (riskDiff !== 0) return riskDiff;
      return a.expiryDate.getTime() - b.expiryDate.getTime();
    });
    return NextResponse.json(sorted);
  }

  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  await ensureDefaults();

  const body = await request.json();
  const {
    category,
    name,
    expiryDate,
    bestBeforeDate,
    price,
    quantity,
    quantityUnit,
  } = body;

  if (!category || !name || !expiryDate) {
    return NextResponse.json(
      { error: "Category, name, and expiry date are required." },
      { status: 400 }
    );
  }

  if (!Object.values(Category).includes(category)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const item = await prisma.item.create({
    data: {
      category,
      name: String(name).trim(),
      expiryDate: new Date(expiryDate),
      bestBeforeDate: bestBeforeDate ? new Date(bestBeforeDate) : null,
      price: price != null && price !== "" ? Number(price) : null,
      quantity: quantity != null && quantity !== "" ? Number(quantity) : null,
      quantityUnit: quantityUnit ? String(quantityUnit).trim() : null,
    },
  });

  return NextResponse.json(item, { status: 201 });
}
