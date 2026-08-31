'use client';

import type { RangeKey } from '@/lib/adminAnalytics';

interface DateRangeSelectorProps {
  value: RangeKey;
  onChange: (key: RangeKey) => void;
  customStart: string;
  customEnd: string;
  onCustomChange: (start: string, end: string) => void;
}

const OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'all', label: 'All Time' },
  { key: 'custom', label: 'Custom' },
];

export default function DateRangeSelector({ value, onChange, customStart, customEnd, onCustomChange }: DateRangeSelectorProps) {
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex flex-wrap gap-1.5">
        {OPTIONS.map((opt) => (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-sm ${
              value === opt.key
                ? 'bg-foreground text-gold-50'
                : 'bg-white text-gray-600 border border-gold-200/50 hover:bg-gold-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {value === 'custom' && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={customStart}
            max={customEnd || today}
            onChange={(e) => onCustomChange(e.target.value, customEnd)}
            className="text-xs px-2 py-1.5 border border-gold-200/50 rounded-sm bg-white text-foreground"
          />
          <span className="text-xs text-muted">to</span>
          <input
            type="date"
            value={customEnd}
            min={customStart}
            max={today}
            onChange={(e) => onCustomChange(customStart, e.target.value)}
            className="text-xs px-2 py-1.5 border border-gold-200/50 rounded-sm bg-white text-foreground"
          />
        </div>
      )}
    </div>
  );
}
