import { SettingsForm } from "@/components/SettingsForm";

export default function SettingsPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-zinc-900">Settings</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Set how often you want reminders. Defaults vary by category — medicine gets more frequent
        alerts than groceries.
      </p>
      <SettingsForm />
    </div>
  );
}
