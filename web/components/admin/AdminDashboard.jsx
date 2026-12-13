'use client';

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  FlaskConical,
  Mail,
  Plane,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  BarList,
  ChartCard,
  Donut,
  EmptyChart,
  Funnel,
  KpiCard,
  Legend,
  RingGauge,
  fmtCompact,
  fmtMoney,
} from '../charts';

const STATUS_COLORS = {
  New: '#C9A227',
  Contacted: '#4F9C7C',
  Qualified: '#2A8F65',
  Closed: '#0B3D2E',
  Pending: '#C9A227',
  Quoted: '#4F9C7C',
  Approved: '#2A8F65',
  Requested: '#C9A227',
  Dispatched: '#4F9C7C',
  Delivered: '#2A8F65',
};

const FEED_ICONS = {
  enquiry: { icon: Mail, color: '#C9A227' },
  quote: { icon: FileSpreadsheet, color: '#4F9C7C' },
  sample: { icon: Plane, color: '#2A8F65' },
  blend: { icon: FlaskConical, color: '#8A6F1D' },
};

function timeAgo(iso) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

function withColors(items) {
  return items.map((i) => ({ ...i, color: STATUS_COLORS[i.label] }));
}

export default function AdminDashboard({ data, role, loading, onRefresh, onNavigate, auditLogs = [] }) {
  if (!data) {
    return (
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl bg-forest/10" />
        ))}
      </div>
    );
  }

  const { kpis, series, funnel, security } = data;
  const canSales = role === 'super_admin' || role === 'export_sales';
  const labels = series.days.map((d) => d.slice(5));
  const insights = [];
  if (kpis.newEnquiries > 0) insights.push({ tone: 'warn', text: `${kpis.newEnquiries} new enquiries are waiting for a first response — reply within 4 business hours to protect conversion.` });
  if (kpis.openQuotes > 0) insights.push({ tone: 'info', text: `${kpis.openQuotes} open quotes worth ${fmtMoney(kpis.pipelineUsd)} — follow up on the oldest ones first.` });
  if (kpis.deltas.enquiries > 0) insights.push({ tone: 'good', text: `Enquiry volume is up ${kpis.deltas.enquiries}% vs the previous 30 days.` });
  if (security && security.mfaEnabled === false) insights.push({ tone: 'bad', text: 'Your account does not have two-factor authentication enabled. Enable it in Settings.' });

  return (
    <div className="mt-6 space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-extrabold text-forest">Executive overview</h2>
          <p className="text-xs text-charcoal-muted">Last {data.rangeDays} days • auto-refreshes every 20 seconds</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-leaf-light px-3 py-1.5 text-[11px] font-extrabold text-forest">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-leaf" />
            </span>
            LIVE • {new Date(data.generatedAt).toLocaleTimeString()}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3 py-1.5 text-[11px] font-extrabold text-forest hover:bg-forest/5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {insights.length > 0 && (
        <div className="grid gap-2 md:grid-cols-2">
          {insights.map((i) => (
            <div
              key={i.text}
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                i.tone === 'bad'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : i.tone === 'warn'
                    ? 'border-harvest/30 bg-harvest-light text-harvest-dark'
                    : i.tone === 'good'
                      ? 'border-leaf/30 bg-leaf-light text-forest'
                      : 'border-leaf/30 bg-leaf-light text-forest'
              }`}
            >
              {i.tone === 'good' ? <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              {i.text}
            </div>
          ))}
        </div>
      )}

      {canSales && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <KpiCard label="Open pipeline" value={fmtMoney(kpis.pipelineUsd)} sub={`${kpis.openQuotes} open quotes`} delta={kpis.deltas.pipeline} spark={series.quoteValueUsd} color="#4F9C7C" icon={DollarSign} />
            <KpiCard label="Won revenue" value={fmtMoney(kpis.wonUsd)} sub={`${kpis.approvedQuotes} approved`} color="#2A8F65" icon={CheckCircle2} spark={series.quoteValueUsd} />
            <KpiCard label="Win rate" value={`${kpis.winRatePct}%`} sub={`Avg deal ${fmtMoney(kpis.avgDealUsd)}`} color="#8A6F1D" icon={Target} />
            <KpiCard label="Enquiries (30d)" value={kpis.last30.enquiries} sub={`${kpis.newEnquiries} awaiting reply`} delta={kpis.deltas.enquiries} spark={series.enquiries} color="#C9A227" icon={Mail} />
            <KpiCard label="Quotes (30d)" value={kpis.last30.quotes} sub={`${kpis.enquiryToQuotePct}% enquiry→quote`} delta={kpis.deltas.quotes} spark={series.quotes} color="#0B3D2E" icon={FileSpreadsheet} />
            <KpiCard label="Sample kits (30d)" value={kpis.last30.samples} sub={`${kpis.totalSamples} all-time`} delta={kpis.deltas.samples} spark={series.samples} color="#7FB59C" icon={Plane} />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <ChartCard title="Demand trend" subtitle="Daily enquiries, quotes and sample kits" className="xl:col-span-2">
              <Legend
                items={[
                  { name: 'Enquiries', color: '#C9A227' },
                  { name: 'Quotes', color: '#4F9C7C' },
                  { name: 'Sample kits', color: '#2A8F65' },
                ]}
              />
              <AreaChart
                labels={labels}
                series={[
                  { name: 'Enquiries', color: '#C9A227', data: series.enquiries },
                  { name: 'Quotes', color: '#4F9C7C', data: series.quotes },
                  { name: 'Sample kits', color: '#2A8F65', data: series.samples },
                ]}
              />
            </ChartCard>
            <ChartCard title="Sales funnel" subtitle="Enquiry → approved order conversion">
              <Funnel stages={funnel} />
              <div className="mt-4 flex items-center justify-around rounded-xl bg-forest/5 p-3">
                <RingGauge value={kpis.enquiryToQuotePct} label="Enq→Quote" size={92} color="#4F9C7C" />
                <RingGauge value={kpis.winRatePct} label="Win rate" size={92} color="#2A8F65" />
              </div>
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="Quote value (USD)" subtitle="Estimated order value per day">
              <AreaChart labels={labels} series={[{ name: 'Value', color: '#0B3D2E', data: series.quoteValueUsd }]} height={200} />
            </ChartCard>
            <ChartCard title="Quote status">
              {data.quoteStatus.length ? <Donut items={withColors(data.quoteStatus)} centerLabel="Quotes" /> : <EmptyChart />}
            </ChartCard>
            <ChartCard title="Lead status">
              {data.enquiryStatus.length ? <Donut items={withColors(data.enquiryStatus)} centerLabel="Leads" /> : <EmptyChart />}
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="Top products by quoted value" subtitle="USD across all quotes">
              <BarList items={data.topProducts.map((p) => ({ label: p.label, value: p.valueUsd }))} valueFormat={(v) => `$${fmtCompact(v)}`} />
            </ChartCard>
            <ChartCard title="Enquiry demand by product">
              <BarList items={data.demandByInterest} />
            </ChartCard>
            <ChartCard title="Sample kit destinations">
              <BarList items={data.countries} />
            </ChartCard>
          </div>

          <div className="grid gap-4 xl:grid-cols-5">
            <ChartCard
              title="Hot leads"
              subtitle="Auto-scored by volume, detail and freshness"
              className="xl:col-span-3"
              actions={
                <button type="button" onClick={() => onNavigate('pipeline')} className="text-[11px] font-extrabold text-harvest hover:underline">
                  Open pipeline →
                </button>
              }
            >
              {data.hotLeads.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-forest/10 text-charcoal-muted">
                        <th className="py-2 pr-3">Score</th>
                        <th className="py-2 pr-3">Company</th>
                        <th className="py-2 pr-3">Interest</th>
                        <th className="py-2 pr-3">Qty</th>
                        <th className="py-2 pr-3">Stage</th>
                        <th className="py-2">Age</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-forest/5">
                      {data.hotLeads.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`inline-flex h-7 w-9 items-center justify-center rounded-lg text-[11px] font-extrabold text-white ${
                                l.score >= 75 ? 'bg-leaf' : l.score >= 55 ? 'bg-harvest' : 'bg-charcoal-muted'
                              }`}
                            >
                              {l.score}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-bold text-forest">{l.company}</div>
                            <div className="text-[11px] text-charcoal-muted">{l.name} • {l.code}</div>
                          </td>
                          <td className="py-2.5 pr-3 text-charcoal">{l.product}</td>
                          <td className="py-2.5 pr-3 font-semibold">{l.quantity}</td>
                          <td className="py-2.5 pr-3">
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white" style={{ background: STATUS_COLORS[l.status] }}>
                              {l.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-charcoal-muted">{timeAgo(l.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyChart text="No open leads — new enquiries will appear here instantly" />
              )}
            </ChartCard>

            <ChartCard title="Live activity" subtitle="Real-time CRM events" className="xl:col-span-2" actions={<Activity className="h-4 w-4 text-leaf" />}>
              {data.activity.length ? (
                <ul className="max-h-80 space-y-3 overflow-y-auto pr-1">
                  {data.activity.map((a, i) => {
                    const meta = FEED_ICONS[a.type] || FEED_ICONS.enquiry;
                    return (
                      <li key={`${a.at}-${i}`} className="flex gap-3">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: `${meta.color}1A`, color: meta.color }}>
                          <meta.icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-forest">{a.title}</div>
                          <div className="truncate text-[11px] text-charcoal-muted">{a.detail}</div>
                        </div>
                        <span className="ml-auto shrink-0 text-[10px] font-semibold text-charcoal-muted">{timeAgo(a.at)}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyChart text="Waiting for activity…" />
              )}
            </ChartCard>
          </div>
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Content performance" subtitle={`${kpis.publishedBlogs} published • ${fmtCompact(kpis.blogViews)} total views`}>
          <BarList items={data.topBlogs.map((b) => ({ ...b, label: b.label.length > 44 ? `${b.label.slice(0, 44)}…` : b.label }))} />
        </ChartCard>

        {security && (
          <ChartCard
            title="Security posture"
            subtitle="Account protection & access monitoring"
            className="lg:col-span-2"
            actions={security.mfaEnabled ? <ShieldCheck className="h-5 w-5 text-leaf" /> : <ShieldAlert className="h-5 w-5 text-red-500" />}
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { l: 'Two-factor auth', v: security.mfaEnabled ? 'Enabled' : 'Not enabled', ok: security.mfaEnabled },
                { l: 'Last sign-in', v: security.lastLoginAt ? new Date(security.lastLoginAt).toLocaleString() : '—', ok: true },
                ...(typeof security.failedLogins7d === 'number'
                  ? [
                      { l: 'Failed logins (7d)', v: security.failedLogins7d, ok: security.failedLogins7d < 5 },
                      { l: 'Admins without 2FA', v: `${security.adminsWithoutMfa}/${security.totalAdmins}`, ok: security.adminsWithoutMfa === 0 },
                    ]
                  : []),
              ].map((s) => (
                <div key={s.l} className={`rounded-xl border p-3 ${s.ok ? 'border-leaf/25 bg-leaf-light/60' : 'border-red-200 bg-red-50'}`}>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">{s.l}</div>
                  <div className={`mt-1 text-sm font-extrabold ${s.ok ? 'text-forest' : 'text-red-600'}`}>{s.v}</div>
                </div>
              ))}
            </div>
            <ul className="mt-4 grid gap-1.5 text-[11px] font-semibold text-charcoal-muted sm:grid-cols-2">
              {['HttpOnly cookie sessions + CSRF double-submit', 'Role-based access (Super Admin / Sales / SEO)', 'Account lockout after repeated failures', 'Immutable audit trail of admin actions'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-leaf" />
                  {t}
                </li>
              ))}
            </ul>
            {security.recentFailures?.length > 0 && (
              <div className="mt-4 rounded-xl border border-harvest/30 bg-harvest-light p-3 text-[11px] text-harvest-dark">
                <div className="font-extrabold">Recent failed sign-ins</div>
                {security.recentFailures.map((f, i) => (
                  <div key={i}>
                    {new Date(f.at).toLocaleString()} • {f.ip || 'unknown IP'} • {f.details}
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
        )}
      </div>

      {role === 'super_admin' && auditLogs.length > 0 && (
        <ChartCard title="Security audit trail" subtitle="Last administrative actions">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Admin</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/5">
                {auditLogs.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5 pr-4 text-charcoal-muted">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-2.5 pr-4 font-semibold text-forest">{log.adminEmail}</td>
                    <td className="py-2.5 pr-4">
                      <span className={`rounded-full px-2.5 py-0.5 font-bold ${log.action.includes('FAILED') ? 'bg-red-50 text-red-600' : 'bg-cream text-forest'}`}>{log.action}</span>
                    </td>
                    <td className="py-2.5 pr-4 text-charcoal">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  );
}
