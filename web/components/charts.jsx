'use client';

import { useId } from 'react';

/* Lightweight dependency-free SVG chart kit shared by Admin CRM & Buyer Portal. */

export const CHART_COLORS = ['#2A8F65', '#C9A227', '#0B3D2E', '#4F9C7C', '#8A6F1D', '#E3C766', '#7FB59C'];

export function fmtCompact(n) {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1e7) return `${(v / 1e7).toFixed(1)}Cr`;
  if (Math.abs(v) >= 1e5) return `${(v / 1e5).toFixed(1)}L`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return String(Math.round(v));
}

export function fmtMoney(n, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      notation: Math.abs(n) >= 1e6 ? 'compact' : 'standard',
    }).format(Number(n) || 0);
  } catch {
    return `${currency} ${Math.round(n || 0)}`;
  }
}

/** Tiny inline trend line. */
export function Sparkline({ data = [], color = '#2A8F65', height = 36, width = 120 }) {
  const id = useId();
  if (!data.length) return <div style={{ height }} />;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const pts = data.map((v, i) => [i * step, height - 3 - ((v - min) / span) * (height - 6)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Multi-series area/line chart. series: [{name, color, data:number[]}], labels: string[] */
export function AreaChart({ series = [], labels = [], height = 240, valueFormat = fmtCompact }) {
  const uid = useId();
  const W = 640;
  const H = height;
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const all = series.flatMap((s) => s.data);
  const max = Math.max(...all, 1);
  const niceMax = Math.ceil(max / 4) * 4 || 4;
  const n = Math.max(labels.length, ...series.map((s) => s.data.length), 2);
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
  const y = (v) => pad.t + (1 - v / niceMax) * (H - pad.t - pad.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * niceMax);
  const everyLabel = Math.ceil(n / 7);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Trend chart">
      <defs>
        {series.map((s, i) => (
          <linearGradient key={s.name} id={`${uid}-${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#0B3D2E" strokeOpacity="0.08" />
          <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#4A5550">
            {valueFormat(t)}
          </text>
        </g>
      ))}
      {labels.map((l, i) =>
        i % everyLabel === 0 ? (
          <text key={`${l}-${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#4A5550">
            {l}
          </text>
        ) : null
      )}
      {series.map((s, si) => {
        const pts = s.data.map((v, i) => [x(i), y(v)]);
        const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        const area = `${line} L${x(s.data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
        return (
          <g key={s.name}>
            <path d={area} fill={`url(#${uid}-${si})`} />
            <path d={line} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
            {pts.length <= 16 &&
              pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.6" fill="#fff" stroke={s.color} strokeWidth="1.6" />)}
          </g>
        );
      })}
    </svg>
  );
}

/** Horizontal ranked bars. items: [{label, value, color?}] */
export function BarList({ items = [], valueFormat = fmtCompact, color = '#2A8F65' }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  if (!items.length) return <EmptyChart text="No data yet" />;
  return (
    <ul className="space-y-3">
      {items.map((it, idx) => (
        <li key={it.label}>
          <div className="flex items-center justify-between text-xs">
            <span className="truncate font-semibold text-forest">{it.label}</span>
            <span className="ml-3 font-bold text-charcoal">{valueFormat(it.value)}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-forest/10">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.max(4, (it.value / max) * 100)}%`, background: it.color || CHART_COLORS[idx % CHART_COLORS.length] || color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Donut with centre label. items: [{label, value, color?}] */
export function Donut({ items = [], size = 160, centerLabel, centerValue }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  const r = 54;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 140 140" style={{ width: size, height: size }} role="img" aria-label="Distribution chart">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#0B3D2E" strokeOpacity="0.08" strokeWidth="16" />
        {total > 0 &&
          items.map((it, i) => {
            const len = (it.value / total) * c;
            const el = (
              <circle
                key={it.label}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={it.color || CHART_COLORS[i % CHART_COLORS.length]}
                strokeWidth="16"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += len;
            return el;
          })}
        <text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0B3D2E">
          {centerValue ?? total}
        </text>
        <text x="70" y="84" textAnchor="middle" fontSize="9" fill="#4A5550">
          {centerLabel || 'Total'}
        </text>
      </svg>
      <ul className="min-w-[120px] flex-1 space-y-1.5 text-xs">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold text-forest">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: it.color || CHART_COLORS[i % CHART_COLORS.length] }} />
              {it.label}
            </span>
            <span className="font-bold text-charcoal">{it.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Conversion funnel. stages: [{label, value}] */
export function Funnel({ stages = [] }) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const prev = i ? stages[i - 1].value : null;
        const pct = prev ? Math.round((s.value / Math.max(prev, 1)) * 100) : 100;
        return (
          <div key={s.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-forest">{s.label}</span>
              <span className="font-bold text-charcoal">
                {s.value}
                {prev !== null && <span className="ml-2 font-semibold text-leaf">{pct}%</span>}
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-lg bg-forest/5">
              <div
                className="flex h-full items-center rounded-lg px-2 text-[10px] font-bold text-white transition-all duration-700"
                style={{ width: `${Math.max(8, (s.value / max) * 100)}%`, background: CHART_COLORS[i % CHART_COLORS.length] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Circular progress / gauge. */
export function RingGauge({ value = 0, max = 100, label, size = 110, color = '#2A8F65' }) {
  const pct = Math.max(0, Math.min(1, value / (max || 1)));
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 110 110" style={{ width: size, height: size }} role="img" aria-label={label}>
      <circle cx="55" cy="55" r={r} fill="none" stroke="#0B3D2E" strokeOpacity="0.1" strokeWidth="10" />
      <circle
        cx="55"
        cy="55"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${pct * c} ${c}`}
        transform="rotate(-90 55 55)"
      />
      <text x="55" y="58" textAnchor="middle" fontSize="20" fontWeight="800" fill="#0B3D2E">
        {Math.round(pct * 100)}%
      </text>
      {label && (
        <text x="55" y="73" textAnchor="middle" fontSize="8" fill="#4A5550">
          {label}
        </text>
      )}
    </svg>
  );
}

/** KPI tile with optional delta + sparkline. */
export function KpiCard({ label, value, sub, delta, spark, color = '#2A8F65', icon: Icon }) {
  const up = typeof delta === 'number' ? delta >= 0 : null;
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between">
        <div className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">{label}</div>
        {Icon && (
          <span className="rounded-xl p-2" style={{ background: `${color}1A`, color }}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end gap-2">
        <div className="font-heading text-3xl font-extrabold text-forest">{value}</div>
        {up !== null && (
          <span className={`mb-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${up ? 'bg-leaf-light text-leaf' : 'bg-red-50 text-red-600'}`}>
            {up ? '▲' : '▼'} {Math.abs(delta)}%
          </span>
        )}
      </div>
      {sub && <div className="mt-0.5 text-xs font-semibold text-charcoal-muted">{sub}</div>}
      {spark && <div className="mt-3"><Sparkline data={spark} color={color} /></div>}
    </div>
  );
}

export function ChartCard({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-forest/10 bg-white p-5 shadow-soft ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-extrabold text-forest">{title}</h3>
          {subtitle && <p className="text-xs text-charcoal-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Legend({ items }) {
  return (
    <div className="mb-2 flex flex-wrap gap-4 text-xs font-semibold text-forest">
      {items.map((i) => (
        <span key={i.name} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
          {i.name}
        </span>
      ))}
    </div>
  );
}

export function EmptyChart({ text = 'No data yet' }) {
  return <div className="flex h-24 items-center justify-center rounded-xl bg-forest/5 text-xs font-semibold text-charcoal-muted">{text}</div>;
}
