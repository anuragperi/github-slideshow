import { NextRequest, NextResponse } from "next/server";
import { ItemStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json();

  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  if (body.action === "finish") {
    const item = await prisma.item.update({
      where: { id },
      data: {
        status: ItemStatus.FINISHED,
        finishedAt: new Date(),
      },
    });
    return NextResponse.json(item);
  }

  if (body.action === "reactivate") {
    const item = await prisma.item.update({
      where: { id },
      data: {
        status: ItemStatus.ACTIVE,
        finishedAt: null,
      },
    });
    return NextResponse.json(item);
  }

  const {
    category,
    name,
    expiryDate,
    bestBeforeDate,
    price,
    quantity,
    quantityUnit,
  } = body;

  const item = await prisma.item.update({
    where: { id },
    data: {
      ...(category && { category }),
      ...(name && { name: String(name).trim() }),
      ...(expiryDate && { expiryDate: new Date(expiryDate) }),
      bestBeforeDate:
        bestBeforeDate === null
          ? null
          : bestBeforeDate
            ? new Date(bestBeforeDate)
            : undefined,
      price: price != null && price !== "" ? Number(price) : null,
      quantity: quantity != null && quantity !== "" ? Number(quantity) : null,
      quantityUnit: quantityUnit != null ? String(quantityUnit).trim() : undefined,
    },
  });

  return NextResponse.json(item);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  await prisma.item.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
