'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/* CRM chart primitives — dark-surface dataviz palette (validated: worst adjacent CVD
   Delta E 10.1, worst adjacent normal-vision Delta E 21.1 on #191919). Categorical hues
   are assigned in this fixed order and never cycled or reused for status meaning. */
export const CHART_SURFACE = '#191919';
export const INK_PRIMARY = '#efefef';
export const INK_SECONDARY = '#9c9c9c';
export const GRIDLINE = '#303030';
export const BASELINE = '#474747';
export const CATEGORICAL = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
export const STATUS = { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d' };

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      setValue(target);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - p) * (1 - p);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);
  return value;
}

/** Stat tile: label, compact value with count-up, optional delta and 12-point sparkline. */
export function KpiTile({ label, value, numeric, suffix = '', prefix = '', delta, deltaGood = 'up', trend = [], accent = CATEGORICAL[0] }) {
  const animated = useCountUp(typeof numeric === 'number' ? numeric : 0);
  const display = typeof numeric === 'number' ? `${prefix}${animated.toLocaleString('en-IN')}${suffix}` : value;
  const deltaUp = typeof delta === 'number' && delta >= 0;
  const deltaColor = delta == null ? '' : (deltaUp ? deltaGood === 'up' : deltaGood !== 'up') ? '#53c556' : '#eb6263';

  const max = Math.max(1, ...trend);
  const points = trend.map((v, i) => {
    const x = trend.length > 1 ? (i / (trend.length - 1)) * 100 : 0;
    const y = 100 - (v / max) * 90 - 5;
    return `${x},${y}`;
  });

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#191919] p-5">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5" style={{ background: accent }} />
      <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: INK_SECONDARY }}>{label}</div>
      <div className="mt-1.5 font-heading text-[26px] font-extrabold leading-none" style={{ color: INK_PRIMARY }}>{display}</div>
      <div className="mt-2 flex items-center justify-between gap-2">
        {delta != null ? (
          <span className="text-xs font-bold" style={{ color: deltaColor }}>
            {deltaUp ? '▲' : '▼'} {Math.abs(delta)}%
          </span>
        ) : <span />}
        {trend.length > 1 && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-6 w-20" aria-hidden="true">
            <polyline points={points.join(' ')} fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </div>
  );
}

/** Horizontal bar chart: magnitude ranking, one hue per row (identity) or a single accent for a plain ranking. */
export function HBarChart({ title, rows, valueKey = 'count', format = (v) => v.toLocaleString('en-IN'), empty = 'No data in this period.', colorBy = 'rank' }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey]) || 0));
  const reduced = useReducedMotion();
  return (
    <section className="rounded-2xl border border-white/10 bg-[#191919] p-5">
      <h3 className="font-heading text-sm font-extrabold" style={{ color: INK_PRIMARY }}>{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs" style={{ color: INK_SECONDARY }}>{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r, i) => {
            const val = Number(r[valueKey]) || 0;
            const pct = Math.max(2, (val / max) * 100);
            const color = colorBy === 'rank' ? CATEGORICAL[i % CATEGORICAL.length] : CATEGORICAL[0];
            return (
              <li key={r.label}>
                <div className="flex items-center justify-between gap-3 text-xs font-bold">
                  <span className="truncate" style={{ color: INK_PRIMARY }}>{r.label}</span>
                  <span className="shrink-0 tabular-nums" style={{ color: INK_SECONDARY }}>{format(val)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: GRIDLINE }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: color }}
                    initial={{ width: reduced ? `${pct}%` : 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Single-series line chart (small multiple) with an animated draw-in, end marker and hover crosshair. */
export function TrendLine({ title, labels, values, accent = CATEGORICAL[0], format = (v) => v.toLocaleString('en-IN'), empty = 'No data in this period.' }) {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);
  const reduced = useReducedMotion();
  const W = 100;
  const H = 40;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * W : W / 2;
    const y = H - (v / max) * (H - 6) - 3;
    return [x, y];
  });
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');

  const onMove = (e) => {
    if (!ref.current || !values.length) return;
    const rect = ref.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    pts.forEach(([x], i) => {
      const d = Math.abs(x - px);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setHover(nearest);
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#191919] p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-sm font-extrabold" style={{ color: INK_PRIMARY }}>{title}</h3>
        {hover != null && (
          <span className="text-xs font-bold tabular-nums" style={{ color: accent }}>
            {labels[hover]}: {format(values[hover])}
          </span>
        )}
      </div>
      {values.length === 0 ? (
        <p className="mt-3 text-xs" style={{ color: INK_SECONDARY }}>{empty}</p>
      ) : (
        <>
          <svg
            ref={ref}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="mt-4 h-28 w-full cursor-crosshair"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
            role="img"
            aria-label={title}
          >
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke={GRIDLINE} strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
            ))}
            <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} stroke={BASELINE} strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
            <motion.path
              d={path}
              fill="none"
              stroke={accent}
              strokeWidth={1.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
            {pts.map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={hover === i ? 2.4 : 1.6}
                fill={accent}
                stroke={CHART_SURFACE}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {hover != null && <line x1={pts[hover][0]} x2={pts[hover][0]} y1={0} y2={H} stroke={accent} strokeWidth={0.3} strokeDasharray="2,1.5" vectorEffect="non-scaling-stroke" />}
          </svg>
          <div className="mt-2 flex justify-between text-[10px] font-bold" style={{ color: INK_SECONDARY }}>
            <span>{labels[0]}</span>
            <span>{labels[labels.length - 1]}</span>
          </div>
        </>
      )}
    </section>
  );
}
