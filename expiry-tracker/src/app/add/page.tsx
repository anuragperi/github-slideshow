import { AddItemForm } from "@/components/AddItemForm";

export default function AddPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-zinc-900">Add item</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Enter the basics — category, name, and expiry date. Price and quantity help prioritize
        risk.
      </p>
      <AddItemForm />
    </div>
  );
}
