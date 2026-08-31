import { createClient } from '@/lib/supabase/client';

export type RangeKey = 'today' | '7d' | '30d' | 'all' | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  uniqueSessions: number;
}

export interface ViewsByDay {
  day: string; // YYYY-MM-DD
  views: number;
}

export interface ViewsByPage {
  path: string;
  views: number;
}

export interface ViewsByDevice {
  deviceType: string;
  views: number;
}

export interface AnalyticsData {
  summary: AnalyticsSummary;
  byDay: ViewsByDay[];
  byPage: ViewsByPage[];
  byDevice: ViewsByDevice[];
  totalOrders: number;
}

// The site launched well after the Unix epoch, so this is a safe
// "beginning of time" lower bound for the "All Time" range.
const EPOCH = new Date('2020-01-01T00:00:00.000Z');

export function getRangeDates(key: RangeKey, customStart?: string, customEnd?: string): DateRange {
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  switch (key) {
    case 'today': {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return { start, end: endOfToday };
    }
    case '7d': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return { start, end: endOfToday };
    }
    case '30d': {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      return { start, end: endOfToday };
    }
    case 'all':
      return { start: EPOCH, end: endOfToday };
    case 'custom': {
      const start = customStart ? new Date(`${customStart}T00:00:00`) : EPOCH;
      const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfToday;
      return { start, end };
    }
  }
}

export async function fetchAnalytics(range: DateRange): Promise<AnalyticsData> {
  const supabase = createClient();
  const startIso = range.start.toISOString();
  // End is exclusive in the SQL functions, so push one millisecond past
  // the requested end instant to make the range inclusive for the user.
  const endIso = new Date(range.end.getTime() + 1).toISOString();

  const [summaryRes, byDayRes, byPageRes, byDeviceRes, ordersRes] = await Promise.all([
    supabase.rpc('analytics_summary', { p_start: startIso, p_end: endIso }),
    supabase.rpc('analytics_views_by_day', { p_start: startIso, p_end: endIso }),
    supabase.rpc('analytics_views_by_page', { p_start: startIso, p_end: endIso, p_limit: 12 }),
    supabase.rpc('analytics_views_by_device', { p_start: startIso, p_end: endIso }),
    supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', startIso).lt('created_at', endIso),
  ]);

  const summaryRow = summaryRes.data?.[0] as
    | { total_views: number; unique_visitors: number; unique_sessions: number }
    | undefined;

  return {
    summary: {
      totalViews: Number(summaryRow?.total_views || 0),
      uniqueVisitors: Number(summaryRow?.unique_visitors || 0),
      uniqueSessions: Number(summaryRow?.unique_sessions || 0),
    },
    byDay: (byDayRes.data || []).map((r: { day: string; views: number }) => ({ day: r.day, views: Number(r.views) })),
    byPage: (byPageRes.data || []).map((r: { path: string; views: number }) => ({ path: r.path, views: Number(r.views) })),
    byDevice: (byDeviceRes.data || []).map((r: { device_type: string; views: number }) => ({
      deviceType: r.device_type,
      views: Number(r.views),
    })),
    totalOrders: ordersRes.count || 0,
  };
}
