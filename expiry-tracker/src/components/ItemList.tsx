"use client";

import { useCallback, useEffect, useState } from "react";
import { ItemRecord } from "@/types/item";
import { ItemCard } from "@/components/ItemCard";

type Tab = "ACTIVE" | "FINISHED";

export function ItemList() {
  const [tab, setTab] = useState<Tab>("ACTIVE");
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async (status: Tab) => {
    setLoading(true);
    const response = await fetch(`/api/items?status=${status}`);
    const data = await response.json();
    setItems(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchItems() {
      const response = await fetch(`/api/items?status=${tab}`);
      const data = await response.json();
      if (!cancelled) {
        setItems(data);
        setLoading(false);
      }
    }

    fetchItems();

    return () => {
      cancelled = true;
    };
  }, [tab]);

  async function handleTabChange(value: Tab) {
    if (value === tab) return;
    setTab(value);
    setLoading(true);
  }

  async function handleFinish(id: string) {
    await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "finish" }),
    });
    loadItems(tab);
  }

  async function handleReactivate(id: string) {
    await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reactivate" }),
    });
    loadItems(tab);
  }

  return (
    <div>
      <div className="mb-4 flex rounded-xl bg-zinc-100 p-1">
        {(["ACTIVE", "FINISHED"] as Tab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => handleTabChange(value)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === value
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {value === "ACTIVE" ? "Active" : "Used up"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-zinc-500">Loading items...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-zinc-700">
            {tab === "ACTIVE" ? "No active items yet" : "No used-up items"}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {tab === "ACTIVE"
              ? "Tap Add to track your first product."
              : "Items you mark as used up will appear here."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <ItemCard
                item={item}
                onFinish={tab === "ACTIVE" ? handleFinish : undefined}
                onReactivate={tab === "FINISHED" ? handleReactivate : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ReminderBanner() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/reminders")
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setCount(data.count ?? 0);
      })
      .catch(() => {
        if (!cancelled) setCount(0);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (count === 0) return null;

  return (
    <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <strong>{count}</strong> item{count === 1 ? "" : "s"} need attention today based on your
      notification settings.
    </div>
  );
}
