"use client";

import { useCallback, useEffect, useState } from "react";
import { SUPPORTED_LANGUAGES, restaurantUpdateSchema } from "@quickmenu/shared";
import type { Restaurant } from "@quickmenu/shared";
import { ApiRequestError, apiRequest } from "../../../lib/api";
import { useAuth } from "../../../lib/auth";
import { useToast } from "../../../components/Toast";
import {
  cardClass,
  eyebrowClass,
  inputClass,
  labelClass,
  primaryButton,
} from "../../../components/ui";

export default function SettingsPage() {
  const { refresh, user } = useAuth();
  const toast = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [form, setForm] = useState({
    name: "",
    defaultLanguage: "en",
    currency: "PKR",
    address: "",
    latitude: "",
    longitude: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const handleAuthError = useCallback(
    async (error: unknown): Promise<boolean> => {
      if (error instanceof ApiRequestError && error.status === 401) {
        const token = await refresh();
        if (!token) toast.push("Your session expired. Please log in again.", "error");
        return true;
      }
      return false;
    },
    [refresh, toast]
  );

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<Restaurant>("/restaurant");
      setRestaurant(data);
      setForm({
        name: data.name,
        defaultLanguage: data.defaultLanguage,
        currency: data.currency,
        address: data.address ?? "",
        latitude: data.latitude === null ? "" : String(data.latitude),
        longitude: data.longitude === null ? "" : String(data.longitude),
      });
    } catch (error) {
      if (await handleAuthError(error)) return;
      toast.push(
        error instanceof ApiRequestError ? error.message : "Could not load settings.",
        "error"
      );
    }
  }, [handleAuthError, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});

    if ((form.latitude.trim() === "") !== (form.longitude.trim() === "")) {
      setErrors({
        latitude: "Enter both coordinates, or leave both empty.",
        longitude: "Enter both coordinates, or leave both empty.",
      });
      return;
    }

    const payload = {
      name: form.name,
      defaultLanguage: form.defaultLanguage,
      currency: form.currency,
      address: form.address.trim() === "" ? null : form.address.trim(),
      latitude: form.latitude.trim() === "" ? null : Number(form.latitude),
      longitude: form.longitude.trim() === "" ? null : Number(form.longitude),
    };
    const parsed = restaurantUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0])] ??= issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    try {
      const updated = await apiRequest<Restaurant>("/restaurant", {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      setRestaurant(updated);
      toast.push("Restaurant profile updated.", "success");
    } catch (error) {
      if (await handleAuthError(error)) return;
      toast.push(
        error instanceof ApiRequestError ? error.message : "Could not save settings.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className={eyebrowClass}>Restaurant</p>
        <h1 className="display mt-1.5 text-[30px] leading-none text-ink">Settings</h1>
        <p className="mt-1.5 text-[13px] text-muted">
          Restaurant profile and the defaults used on every table menu.
        </p>
      </div>

      <form
        onSubmit={(event) => void save(event)}
        className={`${cardClass} space-y-4 p-4 sm:p-5`}
      >
        <label className={labelClass}>
          Restaurant name
          <input
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            className={inputClass}
          />
          {errors.name && <span className="text-xs text-danger">{errors.name}</span>}
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Menu source language
            <select
              value={form.defaultLanguage}
              onChange={(event) =>
                setForm({ ...form, defaultLanguage: event.target.value })
              }
              className={inputClass}
            >
              {SUPPORTED_LANGUAGES.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name} ({language.nativeName})
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Currency
            <input
              value={form.currency}
              maxLength={3}
              onChange={(event) =>
                setForm({ ...form, currency: event.target.value.toUpperCase() })
              }
              className={inputClass}
            />
            {errors.currency && (
              <span className="text-xs text-danger">{errors.currency}</span>
            )}
          </label>
        </div>

        <div className="space-y-1 border-t border-line pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Directions (optional)
          </p>
          <p className="text-[12px] text-muted">
            Shown as a Directions button on the customer menu. In Google Maps,
            right-click your restaurant and click the coordinates to copy them.
          </p>
        </div>

        <label className={labelClass}>
          Address
          <input
            value={form.address}
            onChange={(event) => setForm({ ...form, address: event.target.value })}
            placeholder="12 Mall Road, Lahore"
            className={inputClass}
          />
          {errors.address && <span className="text-xs text-danger">{errors.address}</span>}
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Latitude
            <input
              value={form.latitude}
              inputMode="decimal"
              onChange={(event) => setForm({ ...form, latitude: event.target.value })}
              placeholder="31.5204"
              className={inputClass}
            />
            {errors.latitude && (
              <span className="text-xs text-danger">{errors.latitude}</span>
            )}
          </label>
          <label className={labelClass}>
            Longitude
            <input
              value={form.longitude}
              inputMode="decimal"
              onChange={(event) => setForm({ ...form, longitude: event.target.value })}
              placeholder="74.3587"
              className={inputClass}
            />
            {errors.longitude && (
              <span className="text-xs text-danger">{errors.longitude}</span>
            )}
          </label>
        </div>

        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>

      <section className={`${cardClass} p-4 sm:p-5`}>
        <h2 className={eyebrowClass}>Account</h2>
        <dl className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">Signed in as</dt>
            <dd className="mt-0.5 text-[13px] font-medium text-ink">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">Role</dt>
            <dd className="mt-0.5 text-[13px] font-medium capitalize text-ink">{user?.role}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">Menu slug</dt>
            <dd className="mt-0.5 text-[13px] font-medium text-ink">{restaurant?.slug}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
              Orders processed
            </dt>
            <dd className="mt-0.5 text-[13px] font-medium tabular text-ink">
              {restaurant?.orderCounter ?? 0}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
