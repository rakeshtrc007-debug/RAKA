import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AssetChartData, ChartPoint } from '../types/finance';
import { formatCurrency } from '../utils/financeMath';

interface InteractiveChartProps {
  data: AssetChartData | null;
  loading: boolean;
  range: '1D' | '1W' | '1M' | '1Y';
  onRangeChange: (range: '1D' | '1W' | '1M' | '1Y') => void;
  onRetry: () => void;
  assetTitle: string;
}

const RANGES: Array<'1D' | '1W' | '1M' | '1Y'> = ['1D', '1W', '1M', '1Y'];

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  data,
  loading,
  range,
  onRangeChange,
  onRetry,
  assetTitle,
}) => {
  const [chartMode, setChartMode] = useState<'area' | 'candles'>('area');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = data?.points ?? [];

  const stats = useMemo(() => {
    if (points.length === 0) return null;
    const highs = points.map((p) => p.high);
    const lows = points.map((p) => p.low);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const first = points[0].close;
    const last = points[points.length - 1].close;
    const isPositive = last >= first;
    const span = max - min || Math.max(max * 0.01, 1);
    return { min, max, span, isPositive, first, last };
  }, [points]);

  const width = 760;
  const height = 270;
  const padLeft = 14;
  const padRight = 68;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const activePoint: ChartPoint | null =
    hoverIdx !== null && points[hoverIdx]
      ? points[hoverIdx]
      : points.length > 0
        ? points[points.length - 1]
        : null;

  const getX = (idx: number) => {
    if (points.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (points.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    if (!stats) return padTop + plotH / 2;
    return padTop + (1 - (val - stats.min) / stats.span) * plotH;
  };

  const linePath = useMemo(() => {
    if (points.length === 0 || !stats) return '';
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(2)} ${getY(p.close).toFixed(2)}`)
      .join(' ');
  }, [points, stats]);

  const areaPath = useMemo(() => {
    if (!linePath || points.length === 0) return '';
    const lastX = getX(points.length - 1).toFixed(2);
    const firstX = getX(0).toFixed(2);
    const bottomY = (padTop + plotH).toFixed(2);
    return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [linePath, points.length]);

  const strokeColor = stats?.isPositive ? '#10B981' : '#EF4444';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1628] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{assetTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{data?.delayLabel || 'Historical Series'}</span>
          </div>
          {activePoint && data && (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono tabular-nums text-sm">
              <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {formatCurrency(activePoint.close, data.currency)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activePoint.label}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                H {formatCurrency(activePoint.high, data.currency)} · L{' '}
                {formatCurrency(activePoint.low, data.currency)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setChartMode('area')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'area'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartMode('candles')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'candles'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Candles
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRangeChange(r)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === r
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-[260px] w-full rounded-lg bg-slate-100 dark:bg-slate-900/70 animate-pulse flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          Loading market series...
        </div>
      ) : data?.error || points.length === 0 ? (
        <div className="h-[260px] w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {data?.error || 'Historical chart series is currently unavailable for this symbol.'}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Chart Feed
          </button>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[250px] sm:h-[270px] select-none"
            role="img"
            aria-label={`Price chart for ${assetTitle} (${range})`}
            onMouseLeave={() => setHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = ((e.clientX - rect.left) / rect.width) * width;
              const clamped = Math.max(padLeft, Math.min(padLeft + plotW, relX));
              const ratio = (clamped - padLeft) / plotW;
              const idx = Math.round(ratio * (points.length - 1));
              setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
            }}
          >
            <defs>
              <linearGradient id="rakaChartArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal reference grid lines & Y-axis ticks */}
            {stats &&
              [0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = padTop + frac * plotH;
                const val = stats.max - frac * stats.span;
                return (
                  <g key={frac}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={padLeft + plotW}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800/80"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft + plotW + 8}
                      y={y + 4}
                      fontSize="10"
                      className="fill-slate-500 dark:fill-slate-400 font-mono"
                    >
                      {val >= 1000 ? Math.round(val).toLocaleString() : val.toFixed(2)}
                    </text>
                  </g>
                );
              })}

            {chartMode === 'area' ? (
              <>
                <path d={areaPath} fill="url(#rakaChartArea)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            ) : (
              points.map((p, idx) => {
                const cx = getX(idx);
                const candleW = Math.max(2, Math.min(10, (plotW / points.length) * 0.65));
                const yHigh = getY(p.high);
                const yLow = getY(p.low);
                const yOpen = getY(p.open);
                const yClose = getY(p.close);
                const up = p.close >= p.open;
                const color = up ? '#10B981' : '#EF4444';
                const bodyTop = Math.min(yOpen, yClose);
                const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
                return (
                  <g key={p.time}>
                    <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.2" />
                    <rect
                      x={cx - candleW / 2}
                      y={bodyTop}
                      width={candleW}
                      height={bodyH}
                      fill={color}
                      rx="1"
                    />
                  </g>
                );
              })
            )}

            {/* Hover crosshair */}
            {hoverIdx !== null && points[hoverIdx] && (
              <g>
                <line
                  x1={getX(hoverIdx)}
                  y1={padTop}
                  x2={getX(hoverIdx)}
                  y2={padTop + plotH}
                  stroke="#3B82F6"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={getX(hoverIdx)}
                  cy={getY(points[hoverIdx].close)}
                  r="4.5"
                  fill="#3B82F6"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* X-axis sample labels */}
            {points.length > 2 &&
              [0, Math.floor(points.length / 2), points.length - 1].map((idx) => (
                <text
                  key={idx}
                  x={getX(idx)}
                  y={height - 6}
                  textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
                  fontSize="10"
                  className="fill-slate-500 dark:fill-slate-400 font-mono"
                >
                  {points[idx].label}
                </text>
              ))}
          </svg>
        </div>
      )}
    </div>
  );
};
