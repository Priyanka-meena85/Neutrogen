import { useEffect, useState } from 'react';
import {
  BadgePercent,
  Calculator,
  Container,
  FlaskConical,
  Globe2,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import QuoteCalculator from '../components/QuoteCalculator';
import DistributorMarginCalc from '../components/DistributorMarginCalc';
import DutyEstimator from '../components/DutyEstimator';
import PalletVisualizer from '../components/PalletVisualizer';
import CustomBlendBuilder from '../components/CustomBlendBuilder';
import OemMockupStudio from '../components/OemMockupStudio';
import Footer from '../components/Footer';

const WORKSPACE_TABS = [
  { id: 'all', label: 'All Export Tools', icon: Layers },
  { id: 'quote', label: 'Bulk & Container Quote', icon: Calculator },
  { id: 'margin', label: 'Distributor Margin', icon: BadgePercent },
  { id: 'duty', label: 'Import Duty & Pallet', icon: Globe2 },
  { id: 'oem', label: 'OEM Studio & Custom Blend', icon: FlaskConical },
];

export default function BulkQuotePage() {
  const { t, siteConfig } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [activeTool, setActiveTool] = useState('all');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Promise.all([
      apiRequest('/api/products').catch(() => ({ products: [] })),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
    ]).then(([pRes, bRes]) => {
      setProducts(pRes.products || []);
      setBlogs(bRes.blogs || []);
    });
  }, []);

  const showSection = (id) => activeTool === 'all' || activeTool === id;

  return (
    <main>
      <SeoHead
        title="Export Landed Cost Calculator & Custom OEM Blend Builder | Neutrazine"
        description="Calculate multi-currency FOB/CIF quotes, country import duties, 20ft FCL container utilization, and design custom private-label botanical blends."
        ogImage={siteConfig.defaultOgImage}
      />

      <section className="bg-gradient-to-br from-forest to-forest-dark py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest">
            Export Pricing &amp; OEM Formulation Workspace
          </span>
          <h1 className="mt-2.5 font-heading text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            {t('quoteHeading')}
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm text-cream/85">
            Benchmark live FOB/CIF container rates, simulate pharmacy margins, check destination
            customs duties, or design private-label pouches.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-cream">
              <ShieldCheck className="h-3.5 w-3.5 text-harvest" />
              0% Export GST (LUT)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-cream">
              <Container className="h-3.5 w-3.5 text-leaf" />
              MOQ 25 kg to 20ft FCL
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-cream">
              <Globe2 className="h-3.5 w-3.5 text-harvest" />
              Live Multi-Currency Proforma PDF
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Workspace Tool Switcher */}
      <div className="sticky top-[64px] z-30 border-b border-forest/10 bg-cream/95 backdrop-blur-md lg:top-[96px]">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:justify-center lg:px-8">
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTool === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTool(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-forest text-white shadow-soft'
                    : 'border border-forest/15 bg-white text-forest hover:border-leaf'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-harvest' : 'text-leaf'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {showSection('quote') && <QuoteCalculator products={products} compactHeader />}

      <section className="mx-auto max-w-7xl space-y-10 px-4 py-8 pb-16 sm:px-6 lg:px-8">
        {showSection('margin') && <DistributorMarginCalc />}
        {showSection('duty') && (
          <div className="space-y-10">
            <DutyEstimator />
            <PalletVisualizer />
          </div>
        )}
        {showSection('oem') && (
          <div className="space-y-10">
            <OemMockupStudio />
            <CustomBlendBuilder />
          </div>
        )}
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
