import Link from "next/link";
import { ReminderBanner, ItemList } from "@/components/ItemList";

export default function HomePage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Expiring Soon</h1>
          <p className="text-sm text-zinc-500">Track groceries, cosmetics, medicine & more</p>
        </div>
        <Link
          href="/add"
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          + Add
        </Link>
      </div>

      <ReminderBanner />
      <ItemList />
    </div>
  );
}
