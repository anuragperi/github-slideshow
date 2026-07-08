"use client";

import { useEffect, useState } from "react";
import { ItemCategory } from "@/types/item";

type Rule = {
  category: ItemCategory;
  label: string;
  emoji: string;
  enabled: boolean;
  remindDaysBefore: number[];
  defaultRemindDays: number[];
};

type SettingsResponse = {
  settings: {
    notificationsEnabled: boolean;
    notifyHour: number;
  };
  rules: Rule[];
};

export function SettingsForm() {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pushSupported] = useState(
    () =>
      typeof window !== "undefined" &&
      "Notification" in window &&
      "serviceWorker" in navigator
  );

  useEffect(() => {
    fetch("/api/settings")
      .then((response) => response.json())
      .then(setData);
  }, []);

  async function save(next: SettingsResponse) {
    setSaving(true);
    setMessage(null);

    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: next.settings,
        rules: next.rules.map((rule) => ({
          category: rule.category,
          enabled: rule.enabled,
          remindDaysBefore: rule.remindDaysBefore,
        })),
      }),
    });

    const updated = await response.json();
    setData(updated);
    setSaving(false);
    setMessage("Settings saved.");
  }

  async function enablePush() {
    if (!pushSupported) return;

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setMessage("Notification permission was denied.");
      return;
    }

    await navigator.serviceWorker.register("/sw.js");
    setMessage("Notifications enabled on this device.");
  }

  if (!data) {
    return <p className="py-8 text-center text-sm text-zinc-500">Loading settings...</p>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="text-base font-semibold text-zinc-900">General</h2>
        <label className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm text-zinc-700">Enable reminders</span>
          <input
            type="checkbox"
            checked={data.settings.notificationsEnabled}
            onChange={(event) =>
              save({
                ...data,
                settings: {
                  ...data.settings,
                  notificationsEnabled: event.target.checked,
                },
              })
            }
            className="h-5 w-5 rounded border-zinc-300 text-emerald-600"
          />
        </label>

        <label className="mt-4 block text-sm text-zinc-700">
          Preferred reminder hour
          <select
            value={data.settings.notifyHour}
            onChange={(event) =>
              save({
                ...data,
                settings: {
                  ...data.settings,
                  notifyHour: Number(event.target.value),
                },
              })
            }
            className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2"
          >
            {Array.from({ length: 24 }, (_, hour) => (
              <option key={hour} value={hour}>
                {hour.toString().padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </label>

        {pushSupported && (
          <button
            type="button"
            onClick={enablePush}
            className="mt-4 w-full rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
          >
            Enable push notifications on this device
          </button>
        )}
      </section>

      {data.rules.map((rule, index) => (
        <section key={rule.category} className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900">
              {rule.emoji} {rule.label}
            </h2>
            <input
              type="checkbox"
              checked={rule.enabled}
              onChange={(event) => {
                const rules = [...data.rules];
                rules[index] = { ...rule, enabled: event.target.checked };
                save({ ...data, rules });
              }}
              className="h-5 w-5 rounded border-zinc-300 text-emerald-600"
            />
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Default: {rule.defaultRemindDays.join(", ")} days before expiry
          </p>
          <label className="mt-3 block text-sm text-zinc-700">
            Remind me (days before expiry, comma-separated)
            <input
              type="text"
              value={rule.remindDaysBefore.join(", ")}
              onChange={(event) => {
                const days = event.target.value
                  .split(",")
                  .map((part) => Number(part.trim()))
                  .filter((day) => !Number.isNaN(day) && day > 0);
                const rules = [...data.rules];
                rules[index] = { ...rule, remindDaysBefore: days };
                setData({ ...data, rules });
              }}
              onBlur={() => save(data)}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2"
            />
          </label>
        </section>
      ))}

      {message && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>
      )}
      {saving && <p className="text-center text-xs text-zinc-500">Saving...</p>}
    </div>
  );
}
