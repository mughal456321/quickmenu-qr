"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../lib/auth";
import { apiRequest } from "../../../lib/api";
import { cardClass } from "../../../components/ui";

interface DailyOrderPoint {
  date: string;
  orders: number;
  revenue: number;
}

interface StatusCount {
  status: string;
  count: number;
}

interface TopDish {
  id: string;
  name: string;
  quantity: number;
  revenue: number;
}

interface GovernanceSummary {
  staffTotal: number;
  staffActive: number;
  tablesActive: number;
  menuItemsTotal: number;
  menuItemsInStock: number;
  translationsCached: number;
  jobs: { queued: number; failed: number };
}

interface RestaurantAnalytics {
  dailyOrders: DailyOrderPoint[];
  statusBreakdown: StatusCount[];
  topItems: TopDish[];
  governance: GovernanceSummary;
}

export default function AnalyticsPage() {
  const { accessToken, restaurant } = useAuth();
  const [data, setData] = useState<RestaurantAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    apiRequest<RestaurantAnalytics>("/restaurant/analytics")
      .then((res: RestaurantAnalytics) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load analytics.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const currency = restaurant?.currency ?? "PKR";

  if (error) {
    return (
      <div className={`${cardClass} p-6 text-sm text-danger`} role="alert">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center gap-3 py-12 text-sm text-muted" role="status">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-ink" />
        Loading telemetry and governance analytics�
      </div>
    );
  }

  const maxOrders = Math.max(1, ...data.dailyOrders.map((d) => d.orders));
  const totalOrders = data.statusBreakdown.reduce((sum, s) => sum + s.count, 0);
  const { governance: gov } = data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Admin Workstation � RBAC Protected
        </p>
        <h1 className="display mt-1 text-[28px] leading-tight text-ink">
          Telemetry &amp; Governance
        </h1>
        <p className="mt-1 text-sm text-muted">
          7-day order volume, top dishes, and operational health for {restaurant?.name}.
        </p>
      </header>

      <section aria-label="Governance summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${cardClass} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Kitchen Staff
          </p>
          <p className="display mt-2 text-2xl text-ink">
            {gov.staffActive} / {gov.staffTotal}
          </p>
          <p className="mt-1 text-xs text-muted">Active accounts</p>
        </div>

        <div className={`${cardClass} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Menu Availability
          </p>
          <p className="display mt-2 text-2xl text-ink">
            {gov.menuItemsInStock} / {gov.menuItemsTotal}
          </p>
          <p className="mt-1 text-xs text-muted">Dishes currently in stock</p>
        </div>

        <div className={`${cardClass} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Tables &amp; Cache
          </p>
          <p className="display mt-2 text-2xl text-ink">{gov.tablesActive} tables</p>
          <p className="mt-1 text-xs text-muted">{gov.translationsCached} cached translations</p>
        </div>

        <div className={`${cardClass} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Background Jobs
          </p>
          <p className="display mt-2 text-2xl text-ink">{gov.jobs.queued} queued</p>
          <p className="mt-1 text-xs text-muted">{gov.jobs.failed} failed</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className={`${cardClass} p-5`}>
          <h2 className="text-sm font-semibold text-ink">7-Day Order Volume</h2>
          <p className="mt-0.5 text-xs text-muted">Daily orders over the last week</p>
          <div className="mt-6 flex h-44 items-end gap-2">
            {data.dailyOrders.map((point) => {
              const pct = Math.round((point.orders / maxOrders) * 100);
              return (
                <div key={point.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-medium tabular text-ink2">
                    {point.orders}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-md bg-canvas px-1">
                    <div
                      className="w-full rounded-t bg-ink transition-all"
                      style={{ height: `${Math.max(pct, point.orders > 0 ? 8 : 2)}%` }}
                      title={`${point.date}: ${point.orders} orders (${currency} ${point.revenue.toFixed(0)})`}
                    />
                  </div>
                  <span className="text-[10px] tabular text-muted">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${cardClass} p-5`}>
          <h2 className="text-sm font-semibold text-ink">Order Status Breakdown</h2>
          <p className="mt-0.5 text-xs text-muted">Distribution across lifecycle states</p>
          {data.statusBreakdown.length === 0 ? (
            <p className="mt-8 text-sm text-muted">No orders recorded yet.</p>
          ) : (
            <div className="mt-5 space-y-3">
              {data.statusBreakdown.map((item) => {
                const pct = totalOrders > 0 ? Math.round((item.count / totalOrders) * 100) : 0;
                return (
                  <div key={item.status} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium capitalize text-ink">{item.status}</span>
                      <span className="tabular text-muted">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className={`${cardClass} p-5`}>
        <h2 className="text-sm font-semibold text-ink">Top Ordered Dishes</h2>
        <p className="mt-0.5 text-xs text-muted">Highest-volume items excluding cancelled orders</p>
        {data.topItems.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No dish sales recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
                  <th className="pb-2 pr-4">Dish</th>
                  <th className="pb-2 pr-4">Quantity</th>
                  <th className="pb-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.topItems.map((dish) => (
                  <tr key={dish.id}>
                    <td className="py-2.5 pr-4 font-medium text-ink">{dish.name}</td>
                    <td className="py-2.5 pr-4 tabular text-ink2">{dish.quantity}</td>
                    <td className="py-2.5 text-right tabular text-ink">
                      {currency} {dish.revenue.toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}