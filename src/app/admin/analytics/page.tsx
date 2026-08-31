'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Users, Layers, Percent, Monitor, Smartphone, Tablet } from 'lucide-react';
import DateRangeSelector from '@/components/admin/DateRangeSelector';
import ViewsChart from '@/components/admin/ViewsChart';
import { fetchAnalytics, getRangeDates, type AnalyticsData, type RangeKey } from '@/lib/adminAnalytics';

const PAGE_LABELS: Record<string, string> = {
  '/': 'Home',
  '/products': 'Products',
  '/bundle': 'Bundle',
  '/cart': 'Cart',
  '/checkout': 'Checkout',
  '/about': 'About',
  '/contact': 'Contact',
  '/faq': 'FAQ',
  '/track': 'Track Order',
};

function pageLabel(path: string): string {
  return PAGE_LABELS[path] || path;
}

const DEVICE_ICONS: Record<string, typeof Monitor> = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
};

export default function AdminAnalyticsPage() {
  const [rangeKey, setRangeKey] = useState<RangeKey>('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (rangeKey === 'custom' && (!customStart || !customEnd)) return;
    let active = true;
    const range = getRangeDates(rangeKey, customStart, customEnd);
    fetchAnalytics(range).then((result) => {
      if (!active) return;
      setData(result);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [rangeKey, customStart, customEnd]);

  function handleRangeChange(key: RangeKey) {
    setLoading(true);
    setRangeKey(key);
  }

  function handleCustomChange(start: string, end: string) {
    if (start && end) setLoading(true);
    setCustomStart(start);
    setCustomEnd(end);
  }

  const ratio = data && data.totalOrders > 0 ? data.summary.totalViews / data.totalOrders : null;
  const conversionPct = data && data.summary.totalViews > 0 ? (data.totalOrders / data.summary.totalViews) * 100 : null;

  const summaryCards = [
    { icon: Eye, label: 'Total Views', value: data ? data.summary.totalViews.toLocaleString() : '—' },
    { icon: Users, label: 'Unique Visitors', value: data ? data.summary.uniqueVisitors.toLocaleString() : '—' },
    { icon: Layers, label: 'Sessions', value: data ? data.summary.uniqueSessions.toLocaleString() : '—' },
    {
      icon: Percent,
      label: 'Views : Orders',
      value: ratio ? `${Math.round(ratio).toLocaleString()} : 1` : '—',
      sub: conversionPct !== null ? `${conversionPct.toFixed(2)}% conversion` : undefined,
    },
  ];

  const maxPageViews = data && data.byPage.length > 0 ? data.byPage[0].views : 1;
  const maxDeviceViews = data && data.byDevice.length > 0 ? Math.max(...data.byDevice.map((d) => d.views)) : 1;
  const totalDeviceViews = data ? data.byDevice.reduce((s, d) => s + d.views, 0) : 0;

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-light tracking-wide font-heading">Website Analytics</h1>
        <DateRangeSelector
          value={rangeKey}
          onChange={handleRangeChange}
          customStart={customStart}
          customEnd={customEnd}
          onCustomChange={handleCustomChange}
        />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white p-4 md:p-5 shadow-sm border border-gold-50 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gold-50" />
                  <div className="space-y-2">
                    <div className="h-2.5 w-20 rounded bg-gold-50" />
                    <div className="h-4 w-16 rounded bg-gold-100" />
                  </div>
                </div>
              </div>
            ))
          : summaryCards.map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white p-4 md:p-5 shadow-sm border border-gold-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-cream-100 flex items-center justify-center text-foreground/60 shrink-0">
                    <card.icon size={18} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted">{card.label}</p>
                    <p className="text-lg font-semibold text-foreground truncate">{card.value}</p>
                    {card.sub && <p className="text-[11px] text-muted">{card.sub}</p>}
                  </div>
                </div>
              </motion.div>
            ))}
      </div>

      {/* Chart */}
      <div className="bg-white shadow-sm border border-gold-50 p-4 md:p-5 mb-6">
        <h2 className="font-medium mb-4">Views Over Time</h2>
        {loading ? (
          <div className="h-56 rounded bg-gold-50 animate-pulse" />
        ) : (
          <ViewsChart data={data?.byDay || []} />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Views per page */}
        <div className="bg-white shadow-sm border border-gold-50 p-4 md:p-5">
          <h2 className="font-medium mb-4">Views Per Page</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-6 rounded bg-gold-50 animate-pulse" />
              ))}
            </div>
          ) : data && data.byPage.length > 0 ? (
            <div className="space-y-3">
              {data.byPage.map((p) => (
                <div key={p.path}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-foreground truncate pr-2">{pageLabel(p.path)}</span>
                    <span className="text-muted shrink-0">{p.views.toLocaleString()}</span>
                  </div>
                  <div className="h-1.5 bg-cream-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gold-400 rounded-full"
                      style={{ width: `${Math.max((p.views / maxPageViews) * 100, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No page views recorded in this range yet.</p>
          )}
        </div>

        {/* Device breakdown */}
        <div className="bg-white shadow-sm border border-gold-50 p-4 md:p-5">
          <h2 className="font-medium mb-4">Views By Device</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-6 rounded bg-gold-50 animate-pulse" />
              ))}
            </div>
          ) : data && data.byDevice.length > 0 ? (
            <div className="space-y-3">
              {data.byDevice.map((d) => {
                const Icon = DEVICE_ICONS[d.deviceType] || Monitor;
                const pct = totalDeviceViews > 0 ? (d.views / totalDeviceViews) * 100 : 0;
                return (
                  <div key={d.deviceType}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-2 text-foreground capitalize">
                        <Icon size={14} strokeWidth={1.5} className="text-muted" />
                        {d.deviceType}
                      </span>
                      <span className="text-muted">
                        {d.views.toLocaleString()} · {pct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-cream-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-400 rounded-full"
                        style={{ width: `${Math.max((d.views / maxDeviceViews) * 100, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">No page views recorded in this range yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
