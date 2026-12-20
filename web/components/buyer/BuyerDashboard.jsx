'use client';

import { useMemo, useState } from 'react';
import { Link } from '@/components/router-compat';
import {
  Download,
  FileDown,
  FileText,
  FlaskConical,
  Globe2,
  Mail,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { getApiUrl } from '@/lib/client/api';
import OrderTimeline from './OrderTimeline';
import BuyerExtras from './BuyerExtras';
import { useQuote } from '@/context/QuoteContext';
import {
  AreaChart,
  BarList,
  ChartCard,
  Donut,
  Funnel,
  KpiCard,
  Legend,
  RingGauge,
  fmtMoney,
} from '../charts';

const SAMPLE_STEPS = ['Requested', 'Dispatched', 'Delivered'];

const STATUS_STYLES = {
  Pending: 'bg-harvest-light text-harvest-dark',
  Quoted: 'bg-leaf-light text-forest',
  Approved: 'bg-leaf-light text-leaf',
  Requested: 'bg-harvest-light text-harvest-dark',
  Dispatched: 'bg-leaf-light text-forest',
  Delivered: 'bg-leaf-light text-leaf',
  New: 'bg-harvest-light text-harvest-dark',
  Contacted: 'bg-leaf-light text-forest',
  Qualified: 'bg-cream text-forest',
  Closed: 'bg-forest/10 text-forest',
};

function Badge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${STATUS_STYLES[status] || 'bg-forest/10 text-forest'}`}>
      {status || '—'}
    </span>
  );
}

function monthBuckets(n = 6) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString('en-US', { month: 'short' }) };
  });
}
const monthKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function BuyerDashboard({ buyer, orders, products }) {
  const { reorderQuoteItems, formatPrice, fxRates, siteConfig, setSampleModalOpen } = useQuote();
  const { quotes = [], sampleOrders = [], customBlends = [], enquiries = [] } = orders;
  const [tab, setTab] = useState('quotes');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const quoteUsd = (q) => {
    const inr = Number(q.totalEstimatedInr) || 0;
    return q.currency === 'USD' || !q.currency ? inr * (Number(q.fxRate) || fxRates.USD || 0.0119) : inr * (fxRates.USD || 0.0119);
  };

  const analytics = useMemo(() => {
    const buckets = monthBuckets(6);
    const zero = () => Object.fromEntries(buckets.map((b) => [b.key, 0]));
    const value = zero();
    const qCount = zero();
    const sCount = zero();
    const bCount = zero();
    const eCount = zero();
    quotes.forEach((q) => {
      const k = monthKey(q.createdAt);
      if (k in value) {
        value[k] += quoteUsd(q);
        qCount[k] += 1;
      }
    });
    sampleOrders.forEach((s) => { const k = monthKey(s.createdAt); if (k in sCount) sCount[k] += 1; });
    customBlends.forEach((b) => { const k = monthKey(b.createdAt); if (k in bCount) bCount[k] += 1; });
    enquiries.forEach((e) => { const k = monthKey(e.createdAt); if (k in eCount) eCount[k] += 1; });
    const arr = (o) => buckets.map((b) => o[b.key]);

    const kgByProduct = {};
    quotes.forEach((q) =>
      (q.items || []).forEach((i) => {
        kgByProduct[i.productName] = (kgByProduct[i.productName] || 0) + (Number(i.quantityKg) || 0);
      })
    );
    const topProducts = Object.entries(kgByProduct)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, v]) => ({ label, value: v }));

    const totalUsd = quotes.reduce((a, q) => a + quoteUsd(q), 0);
    const approved = quotes.filter((q) => q.status === 'Approved');
    const open = quotes.filter((q) => q.status !== 'Approved');
    const inTransit = sampleOrders.filter((s) => s.status !== 'Delivered').length;
    const totalKg = Object.values(kgByProduct).reduce((a, b) => a + b, 0);

    return {
      labels: buckets.map((b) => b.label),
      valueSeries: arr(value),
      spark: { value: arr(value), q: arr(qCount), s: arr(sCount), b: arr(bCount), e: arr(eCount) },
      topProducts,
      totalUsd,
      approvedUsd: approved.reduce((a, q) => a + quoteUsd(q), 0),
      approvedCount: approved.length,
      openCount: open.length,
      inTransit,
      totalKg,
      avgQuote: quotes.length ? totalUsd / quotes.length : 0,
      statusMix: [
        { label: 'Quotes pending', value: quotes.filter((q) => q.status === 'Pending').length, color: '#C9A227' },
        { label: 'Quoted', value: quotes.filter((q) => q.status === 'Quoted').length, color: '#4F9C7C' },
        { label: 'Approved', value: approved.length, color: '#2A8F65' },
        { label: 'Samples in transit', value: inTransit, color: '#8A6F1D' },
        { label: 'Samples delivered', value: sampleOrders.length - inTransit, color: '#0B3D2E' },
        { label: 'OEM blends', value: customBlends.length, color: '#E3C766' },
      ].filter((i) => i.value > 0),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotes, sampleOrders, customBlends, enquiries, fxRates]);

  const completeness = useMemo(() => {
    const checks = [
      ['Name', buyer.name],
      ['Company', buyer.companyName],
      ['Business email', buyer.email],
      ['Phone / WhatsApp', buyer.phone],
      ['Country', buyer.country],
      ['First quote requested', quotes.length > 0],
      ['Sample kit ordered', sampleOrders.length > 0],
    ];
    const done = checks.filter(([, v]) => Boolean(v)).length;
    return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(([, v]) => !v).map(([l]) => l) };
  }, [buyer, quotes, sampleOrders]);

  const exportQuotesCsv = () => {
    const header = ['Quote Code', 'Date', 'Status', 'Incoterm', 'Packaging', 'Items', 'Total (INR)', 'Total (USD)'];
    const rows = quotes.map((q) => [
      q.quoteCode,
      new Date(q.createdAt).toISOString().slice(0, 10),
      q.status,
      q.incoterm || q.destination,
      q.packaging,
      (q.items || []).map((i) => `${i.productName} ${i.quantityKg}kg`).join('; '),
      q.totalEstimatedInr,
      quoteUsd(q).toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `nutragen-quotes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusOptions = {
    quotes: ['Pending', 'Quoted', 'Approved'],
    samples: SAMPLE_STEPS,
    blends: [...new Set(customBlends.map((b) => b.status).filter(Boolean))],
    enquiries: ['New', 'Contacted', 'Qualified', 'Closed'],
  };

  const q = query.trim().toLowerCase();
  const match = (status, ...fields) =>
    (statusFilter === 'All' || status === statusFilter) && (!q || fields.join(' ').toLowerCase().includes(q));

  const filtered = {
    quotes: quotes.filter((x) => match(x.status, x.quoteCode, x.incoterm, x.packaging, (x.items || []).map((i) => i.productName).join(' '))),
    samples: sampleOrders.filter((x) => match(x.status, x.sampleCode, (x.selectedProducts || []).join(' '), x.country)),
    blends: customBlends.filter((x) => match(x.status, x.blendCode, (x.components || []).map((c) => c.productName).join(' '))),
    enquiries: enquiries.filter((x) => match(x.status, x.enquiryCode, x.productInterest, x.message)),
  };

  const tabs = [
    ['quotes', 'Quotes', quotes.length, ShoppingBag],
    ['samples', 'Sample Kits', sampleOrders.length, Package],
    ['blends', 'OEM Blends', customBlends.length, FlaskConical],
    ['enquiries', 'Enquiries', enquiries.length, Mail],
  ];

  const wa = (siteConfig.whatsappNumber || '').replace(/\D/g, '');
  const usdInr = fxRates.USD ? 1 / fxRates.USD : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const nextSample = sampleOrders.find((s) => s.status !== 'Delivered');

  return (
    <div className="space-y-6">
      {/* Welcome + completeness */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-dark via-forest to-forest-light p-6 text-white shadow-elevated lg:col-span-2">
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-harvest/25 blur-3xl" />
          <div className="relative">
            <div className="text-xs font-bold uppercase tracking-wider text-harvest">{greeting}</div>
            <h2 className="mt-1 font-heading text-2xl font-extrabold sm:text-3xl">{buyer.name || buyer.companyName}</h2>
            <p className="mt-1 text-sm text-cream/85">
              {buyer.companyName} · {buyer.country}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {buyer.contractDiscountPct > 0 && (
                <span className="rounded-full bg-harvest px-3.5 py-1 text-xs font-extrabold text-forest-dark">
                  Contract tier: {buyer.contractDiscountPct}% off active
                </span>
              )}
              <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold">
                {analytics.openCount} open quote{analytics.openCount === 1 ? '' : 's'}
              </span>
              <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold">
                {analytics.inTransit} sample{analytics.inTransit === 1 ? '' : 's'} in progress
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/bulk-quote" className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-xs font-extrabold text-forest-dark hover:bg-harvest-dark hover:text-white">
                <Plus className="h-4 w-4" /> Request New Quote
              </Link>
              <button type="button" onClick={() => setSampleModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-extrabold hover:bg-white/25">
                <Package className="h-4 w-4" /> Order Sample Kit
              </button>
              <Link to="/quality" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-extrabold hover:bg-white/25">
                <ShieldCheck className="h-4 w-4" /> Compliance Docs
              </Link>
              {wa && (
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hello, this is ${buyer.name} from ${buyer.companyName}.`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-leaf px-4 py-2 text-xs font-extrabold hover:bg-leaf/90">
                  <MessageCircle className="h-4 w-4" /> Account Manager
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <RingGauge value={completeness.pct} label="Profile" color={completeness.pct >= 80 ? '#2A8F65' : '#C9A227'} />
          <div className="text-xs">
            <div className="font-heading text-sm font-extrabold text-forest">Account completeness</div>
            {completeness.missing.length ? (
              <p className="mt-1 text-charcoal-muted">Next up: {completeness.missing.slice(0, 2).join(' · ')}</p>
            ) : (
              <p className="mt-1 font-semibold text-leaf">All set — priority support unlocked.</p>
            )}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard label="Quoted value" value={fmtMoney(analytics.totalUsd)} sub={`avg ${fmtMoney(analytics.avgQuote)} / quote`} spark={analytics.spark.value} icon={TrendingUp} />
        <KpiCard label="Open quotes" value={analytics.openCount} sub="Awaiting approval" spark={analytics.spark.q} color="#C9A227" icon={FileText} />
        <KpiCard label="Approved" value={analytics.approvedCount} sub={fmtMoney(analytics.approvedUsd)} spark={analytics.spark.q} color="#0B3D2E" icon={ShieldCheck} />
        <KpiCard label="Sample kits" value={sampleOrders.length} sub={`${analytics.inTransit} in transit`} spark={analytics.spark.s} color="#8A6F1D" icon={Truck} />
        <KpiCard label="OEM blends" value={customBlends.length} sub="Custom formulations" spark={analytics.spark.b} color="#E3C766" icon={FlaskConical} />
        <KpiCard label="Enquiries" value={enquiries.length} sub={`${Math.round(analytics.totalKg).toLocaleString()} kg quoted`} spark={analytics.spark.e} color="#4F9C7C" icon={Mail} />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Quoted value by month" subtitle="Last 6 months · converted to USD">
          <Legend items={[{ name: 'Quoted value (USD)', color: '#2A8F65' }]} />
          <AreaChart labels={analytics.labels} series={[{ name: 'Quoted value', color: '#2A8F65', data: analytics.valueSeries }]} valueFormat={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}K` : Math.round(v)}`} />
        </ChartCard>
        <ChartCard title="Order status mix" subtitle="Across quotes, samples & blends">
          {analytics.statusMix.length ? (
            <Donut items={analytics.statusMix} centerLabel="Orders" size={140} />
          ) : (
            <p className="rounded-xl bg-forest/5 p-6 text-center text-xs font-semibold text-charcoal-muted">Place your first order to see this chart.</p>
          )}
        </ChartCard>
        <ChartCard title="Top products by volume" subtitle="Kilograms across all quotes">
          <BarList items={analytics.topProducts} valueFormat={(v) => `${Math.round(v).toLocaleString()} kg`} />
        </ChartCard>
        <ChartCard title="Procurement funnel" subtitle="Enquiry → Quote → Approved">
          <Funnel stages={[{ label: 'Enquiries', value: enquiries.length }, { label: 'Quotes', value: quotes.length }, { label: 'Approved', value: analytics.approvedCount }]} />
        </ChartCard>
        <ChartCard title="Trade insights" subtitle="Market & compliance watch">
          <ul className="space-y-3 text-xs">
            <li className="flex items-start gap-2.5 rounded-xl bg-cream/70 p-3">
              <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <span>
                <span className="block font-extrabold text-forest">Live FX · 1 USD ≈ ₹{usdInr ? usdInr.toFixed(2) : '—'}</span>
                <span className="text-charcoal-muted">EUR {fxRates.EUR ? (fxRates.EUR / fxRates.USD).toFixed(3) : '—'} · AED {fxRates.AED ? (fxRates.AED / fxRates.USD).toFixed(3) : '—'} per USD. Quotes lock the rate at creation.</span>
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-xl bg-cream/70 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
              <span>
                <span className="block font-extrabold text-forest">EU/USDA organic import paperwork</span>
                <span className="text-charcoal-muted">Keep TRACES / NOP import certificates ready 14 days before sailing.</span>
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-xl bg-cream/70 p-3">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
              <span>
                <span className="block font-extrabold text-forest">Lead time</span>
                <span className="text-charcoal-muted">Approved quotes ship FOB Nhava Sheva in 14–21 days; samples via DHL in 3–5 days.</span>
              </span>
            </li>
          </ul>
        </ChartCard>
      </div>

      {/* Sample tracker */}
      {sampleOrders.length > 0 && (
        <ChartCard title="Sample kit tracker" subtitle={nextSample ? `Latest active kit: ${nextSample.sampleCode}` : 'All kits delivered'}>
          <div className="grid gap-4 md:grid-cols-2">
            {sampleOrders.slice(0, 4).map((s) => {
              const idx = Math.max(0, SAMPLE_STEPS.indexOf(s.status));
              return (
                <div key={s._id} className="rounded-2xl border border-forest/10 bg-cream/40 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-heading text-sm font-extrabold text-forest">{s.sampleCode}</span>
                    <Badge status={s.status} />
                  </div>
                  <div className="mt-1 truncate text-xs text-charcoal-muted">{(s.selectedProducts || []).join(' • ')}</div>
                  <ol className="mt-4 flex items-center" aria-label={`Progress: ${s.status}`}>
                    {SAMPLE_STEPS.map((step, i) => (
                      <li key={step} className="flex flex-1 items-center last:flex-none">
                        <span className="flex flex-col items-center">
                          <span className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-extrabold ${i <= idx ? 'bg-forest text-white' : 'bg-forest/10 text-charcoal-muted'}`}>{i < idx ? '✓' : i + 1}</span>
                          <span className="mt-1 text-[10px] font-bold text-forest">{step}</span>
                        </span>
                        {i < SAMPLE_STEPS.length - 1 && <span className={`mx-1 mb-4 h-1 flex-1 rounded-full ${i < idx ? 'bg-leaf' : 'bg-forest/10'}`} />}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}

      <BuyerExtras products={products} quotes={quotes} />

      {/* Records */}
      <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Records" className="flex flex-wrap gap-2">
            {tabs.map(([id, label, count, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => {
                  setTab(id);
                  setStatusFilter('All');
                  setQuery('');
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition ${tab === id ? 'bg-forest text-white shadow-soft' : 'border border-forest/15 text-forest hover:bg-forest/5'}`}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span className={`rounded-full px-1.5 text-[10px] ${tab === id ? 'bg-white/20' : 'bg-forest/10'}`}>{count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-muted" />
              <input aria-label="Search records" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" className="w-40 rounded-full border border-forest/15 bg-cream/40 py-2 pl-8 pr-3 text-xs outline-none focus:border-leaf sm:w-52" />
            </label>
            <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-full border border-forest/15 bg-cream/40 px-3 py-2 text-xs font-bold text-forest outline-none">
              <option>All</option>
              {statusOptions[tab].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {tab === 'quotes' && quotes.length > 0 && (
              <button type="button" onClick={exportQuotesCsv} className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 px-3.5 py-2 text-xs font-extrabold text-forest hover:bg-forest hover:text-white">
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {filtered[tab].length === 0 && (
            <div className="rounded-2xl border border-dashed border-forest/20 bg-cream/40 p-8 text-center text-xs text-charcoal-muted">
              {(tab === 'quotes' ? quotes : tab === 'samples' ? sampleOrders : tab === 'blends' ? customBlends : enquiries).length === 0 ? (
                <>
                  Nothing here yet for {buyer.email}.{' '}
                  <Link to={tab === 'samples' ? '/contact' : '/bulk-quote'} className="font-extrabold text-harvest hover:underline">
                    Get started →
                  </Link>
                </>
              ) : (
                'No records match your filters.'
              )}
            </div>
          )}

          {tab === 'quotes' &&
            filtered.quotes.map((x) => (
              <article key={x._id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs transition hover:border-leaf/40 hover:shadow-soft">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-heading text-sm font-extrabold text-forest">
                    {x.quoteCode} <Badge status={x.status} />
                    <span className="text-[11px] font-semibold text-charcoal-muted">{new Date(x.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-1 text-charcoal-muted">
                    {x.incoterm || x.destination} · {x.packaging} · {(x.items || []).map((i) => `${i.productName} (${i.quantityKg}kg)`).join(', ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-heading text-base font-extrabold text-forest">{formatPrice(x.totalEstimatedInr, 0)}</div>
                  <div className="text-[11px] text-charcoal-muted">≈ {fmtMoney(quoteUsd(x))} USD</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={getApiUrl(`/api/quotes/${x.quoteCode}/proforma.pdf?email=${encodeURIComponent(x.email)}`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1.5 font-bold text-forest hover:bg-forest hover:text-white">
                    <FileDown className="h-3.5 w-3.5" /> Proforma PDF
                  </a>
                  <button type="button" onClick={() => reorderQuoteItems(x.items, products)} className="inline-flex items-center gap-1 rounded-full bg-harvest px-3.5 py-1.5 font-bold text-forest-dark hover:bg-harvest-dark hover:text-white">
                    <RefreshCw className="h-3.5 w-3.5" /> Reorder
                  </button>
                </div>
                <OrderTimeline fulfilment={x.fulfilment} />
              </article>
            ))}

          {tab === 'samples' &&
            filtered.samples.map((x) => (
              <article key={x._id} className="rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-sm font-extrabold text-forest">{x.sampleCode}</span>
                  <Badge status={x.status} />
                </div>
                <div className="mt-1 text-charcoal-muted">{(x.selectedProducts || []).join(' • ')} · {x.country}</div>
              </article>
            ))}

          {tab === 'blends' &&
            filtered.blends.map((x) => (
              <article key={x._id} className="rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-sm font-extrabold text-forest">{x.blendCode} · {x.quantityKg} kg</span>
                  <Badge status={x.status} />
                </div>
                <div className="mt-1 text-charcoal-muted">{(x.components || []).map((c) => `${c.percentage}% ${c.productName}`).join(' + ')}</div>
              </article>
            ))}

          {tab === 'enquiries' &&
            filtered.enquiries.map((x) => (
              <article key={x._id} className="rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-sm font-extrabold text-forest">{x.enquiryCode} · {x.productInterest}</span>
                  <Badge status={x.status} />
                </div>
                <div className="mt-1 text-charcoal-muted">{x.quantity} · {new Date(x.createdAt).toLocaleDateString()}</div>
              </article>
            ))}
        </div>
      </section>
    </div>
  );
}
