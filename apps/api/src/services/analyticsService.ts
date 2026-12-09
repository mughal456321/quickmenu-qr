import { pool } from "../db";
import { getJobStats } from "../jobs";

export interface DailyOrderPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface TopDish {
  id: string;
  name: string;
  quantity: number;
  revenue: number;
}

export interface GovernanceSummary {
  staffTotal: number;
  staffActive: number;
  tablesActive: number;
  menuItemsTotal: number;
  menuItemsInStock: number;
  translationsCached: number;
  jobs: { queued: number; failed: number };
}

export interface RestaurantAnalytics {
  dailyOrders: DailyOrderPoint[];
  statusBreakdown: StatusCount[];
  topItems: TopDish[];
  governance: GovernanceSummary;
}

/**
 * Aggregates 7-day order telemetry, top dishes, and governance counts for a
 * single restaurant tenant.
 */
export async function getRestaurantAnalytics(
  restaurantId: string
): Promise<RestaurantAnalytics> {
  const [dailyRes, statusRes, topRes, govRes, jobs] = await Promise.all([
    pool.query<{ day: string; orders: string; revenue: string }>(
      `SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
              COUNT(o.id)::text AS orders,
              COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total ELSE 0 END), 0)::text AS revenue
         FROM generate_series(
                (CURRENT_DATE - INTERVAL '6 days')::date,
                CURRENT_DATE::date,
                INTERVAL '1 day'
              ) AS d
         LEFT JOIN orders o
           ON o.restaurant_id = $1
          AND o.created_at::date = d::date
        GROUP BY d::date
        ORDER BY d::date ASC`,
      [restaurantId]
    ),
    pool.query<{ status: string; count: string }>(
      `SELECT status::text AS status, COUNT(*)::text AS count
         FROM orders
        WHERE restaurant_id = $1
        GROUP BY status
        ORDER BY count DESC`,
      [restaurantId]
    ),
    pool.query<{ id: string; name: string; quantity: string; revenue: string }>(
      `SELECT COALESCE(oi.item_id::text, oi.item_name) AS id,
              oi.item_name AS name,
              COALESCE(SUM(oi.quantity), 0)::text AS quantity,
              COALESCE(SUM(oi.quantity * oi.unit_price), 0)::text AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
        WHERE o.restaurant_id = $1
          AND o.status <> 'cancelled'
        GROUP BY COALESCE(oi.item_id::text, oi.item_name), oi.item_name
        ORDER BY SUM(oi.quantity) DESC, SUM(oi.quantity * oi.unit_price) DESC
        LIMIT 5`,
      [restaurantId]
    ),
    pool.query<{
      staff_total: string;
      staff_active: string;
      tables_active: string;
      items_total: string;
      items_in_stock: string;
      translations_cached: string;
    }>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE restaurant_id = $1 AND role = 'kitchen')::text AS staff_total,
         (SELECT COUNT(*) FROM users WHERE restaurant_id = $1 AND role = 'kitchen' AND is_active)::text AS staff_active,
         (SELECT COUNT(*) FROM restaurant_tables WHERE restaurant_id = $1 AND is_active)::text AS tables_active,
         (SELECT COUNT(*) FROM menu_items WHERE restaurant_id = $1)::text AS items_total,
         (SELECT COUNT(*) FROM menu_items WHERE restaurant_id = $1 AND is_available)::text AS items_in_stock,
         (SELECT COUNT(*) FROM translations WHERE restaurant_id = $1)::text AS translations_cached`,
      [restaurantId]
    ),
    getJobStats(),
  ]);

  const g = govRes.rows[0]!;
  return {
    dailyOrders: dailyRes.rows.map((r) => ({
      date: r.day,
      orders: Number.parseInt(r.orders, 10),
      revenue: Number.parseFloat(r.revenue),
    })),
    statusBreakdown: statusRes.rows.map((r) => ({
      status: r.status,
      count: Number.parseInt(r.count, 10),
    })),
    topItems: topRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      quantity: Number.parseInt(r.quantity, 10),
      revenue: Number.parseFloat(r.revenue),
    })),
    governance: {
      staffTotal: Number.parseInt(g.staff_total, 10),
      staffActive: Number.parseInt(g.staff_active, 10),
      tablesActive: Number.parseInt(g.tables_active, 10),
      menuItemsTotal: Number.parseInt(g.items_total, 10),
      menuItemsInStock: Number.parseInt(g.items_in_stock, 10),
      translationsCached: Number.parseInt(g.translations_cached, 10),
      jobs,
    },
  };
}