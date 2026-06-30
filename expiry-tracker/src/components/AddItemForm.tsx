"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ItemCategory } from "@/types/item";
import { CATEGORIES, CATEGORY_CONFIG } from "@/lib/categories";

export function AddItemForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<ItemCategory>("GROCERY");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(event.currentTarget);

    const payload = {
      category,
      name: form.get("name"),
      expiryDate: form.get("expiryDate"),
      bestBeforeDate: form.get("bestBeforeDate") || null,
      price: form.get("price"),
      quantity: form.get("quantity"),
      quantityUnit: form.get("quantityUnit"),
    };

    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Could not save item.");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium text-zinc-700">Category</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATEGORIES.map((value) => {
            const config = CATEGORY_CONFIG[value];
            const selected = category === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                  selected
                    ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <span className="mr-1">{config.emoji}</span>
                {config.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-zinc-500">{CATEGORY_CONFIG[category].description}</p>
      </div>

      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium text-zinc-700">
          Product name *
        </label>
        <input
          id="name"
          name="name"
          required
          placeholder="e.g. Milk, Face cream, Paracetamol"
          className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="expiryDate" className="mb-1 block text-sm font-medium text-zinc-700">
            Expiry date *
          </label>
          <input
            id="expiryDate"
            name="expiryDate"
            type="date"
            required
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
        </div>
        <div>
          <label htmlFor="bestBeforeDate" className="mb-1 block text-sm font-medium text-zinc-700">
            Best before (optional)
          </label>
          <input
            id="bestBeforeDate"
            name="bestBeforeDate"
            type="date"
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="price" className="mb-1 block text-sm font-medium text-zinc-700">
            Price (optional)
          </label>
          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            placeholder="120"
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
        </div>
        <div>
          <label htmlFor="quantity" className="mb-1 block text-sm font-medium text-zinc-700">
            Quantity
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min="0"
            step="0.01"
            placeholder="1"
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
        </div>
        <div>
          <label htmlFor="quantityUnit" className="mb-1 block text-sm font-medium text-zinc-700">
            Unit
          </label>
          <input
            id="quantityUnit"
            name="quantityUnit"
            placeholder="pcs, g, ml"
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {loading ? "Saving..." : "Save item"}
      </button>
    </form>
  );
}
