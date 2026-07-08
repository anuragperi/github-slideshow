import { ItemRecord } from "@/types/item";
import { getCategoryEmoji, getCategoryLabel } from "@/lib/categories";
import { formatDaysUntil, getUrgency } from "@/lib/items";

const urgencyStyles = {
  expired: "border-red-200 bg-red-50",
  critical: "border-orange-200 bg-orange-50",
  warning: "border-amber-200 bg-amber-50",
  ok: "border-zinc-200 bg-white",
};

const urgencyBadge = {
  expired: "bg-red-100 text-red-800",
  critical: "bg-orange-100 text-orange-800",
  warning: "bg-amber-100 text-amber-800",
  ok: "bg-emerald-100 text-emerald-800",
};

type ItemCardProps = {
  item: ItemRecord;
  onFinish?: (id: string) => void;
  onReactivate?: (id: string) => void;
  showActions?: boolean;
};

export function ItemCard({
  item,
  onFinish,
  onReactivate,
  showActions = true,
}: ItemCardProps) {
  const expiryDate = new Date(item.expiryDate);
  const urgency = getUrgency(expiryDate, item.status);
  const isFinished = item.status === "FINISHED";

  return (
    <article
      className={`rounded-2xl border p-4 shadow-sm transition-shadow hover:shadow-md ${urgencyStyles[urgency]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span aria-hidden>{getCategoryEmoji(item.category)}</span>
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {getCategoryLabel(item.category)}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${urgencyBadge[urgency]}`}
            >
              {urgency}
            </span>
          </div>
          <h3 className="truncate text-base font-semibold text-zinc-900">{item.name}</h3>
          <p className="mt-1 text-sm text-zinc-600">{formatDaysUntil(expiryDate)}</p>
          {(item.price != null || item.quantity != null) && (
            <p className="mt-1 text-xs text-zinc-500">
              {item.price != null && `₹${item.price.toFixed(0)}`}
              {item.price != null && item.quantity != null && " · "}
              {item.quantity != null &&
                `${item.quantity}${item.quantityUnit ? ` ${item.quantityUnit}` : ""}`}
            </p>
          )}
        </div>
      </div>

      {showActions && (
        <div className="mt-3 flex gap-2">
          {!isFinished && onFinish && (
            <button
              type="button"
              onClick={() => onFinish(item.id)}
              className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              Mark as used up
            </button>
          )}
          {isFinished && onReactivate && (
            <button
              type="button"
              onClick={() => onReactivate(item.id)}
              className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Move back to active
            </button>
          )}
        </div>
      )}
    </article>
  );
}
