'use client';

import { useState } from 'react';
import type { ViewsByDay } from '@/lib/adminAnalytics';

interface ViewsChartProps {
  data: ViewsByDay[];
}

function formatDayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ViewsChart({ data }: ViewsChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-muted">
        No views recorded in this range yet.
      </div>
    );
  }

  const width = 600;
  const height = 220;
  const paddingTop = 24;
  const paddingBottom = 28;
  const chartHeight = height - paddingTop - paddingBottom;
  const max = Math.max(...data.map((d) => d.views), 1);
  const barGap = 4;
  const barWidth = data.length > 0 ? Math.max((width - barGap * (data.length - 1)) / data.length, 2) : 0;

  // Avoid crowding the x-axis with too many date labels on wide ranges.
  const labelStep = Math.max(1, Math.ceil(data.length / 7));
  const active = activeIndex !== null ? data[activeIndex] : null;

  return (
    <div className="relative">
      {active && (
        <div className="absolute top-0 right-0 text-right bg-foreground text-cream-50 text-xs px-2.5 py-1.5 rounded">
          <div className="font-medium">{active.views.toLocaleString()} views</div>
          <div className="text-cream-200 text-[10px]">{formatDayLabel(active.day)}</div>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56"
        preserveAspectRatio="none"
        role="img"
        aria-label="Website views over time"
      >
        {data.map((d, i) => {
          const barHeight = (d.views / max) * chartHeight;
          const x = i * (barWidth + barGap);
          const y = paddingTop + (chartHeight - barHeight);
          const isActive = activeIndex === i;
          const showLabel = i % labelStep === 0 || i === data.length - 1;
          return (
            <g key={d.day}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 1.5)}
                rx={1.5}
                className={isActive ? 'fill-gold-500' : 'fill-gold-300'}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseLeave={() => setActiveIndex(null)}
                onTouchStart={() => setActiveIndex(i)}
              />
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-muted"
                  fontSize="9"
                >
                  {formatDayLabel(d.day)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
