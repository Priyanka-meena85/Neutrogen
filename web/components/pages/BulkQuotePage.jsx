'use client';

import { useEffect, useState } from 'react';
import {
  BadgePercent,
  Calculator,
  FlaskConical,
  Globe2,
  Layers,
} from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import QuoteSteps from '@/components/inner/QuoteSteps';
import QuoteCalculator from '@/components/QuoteCalculator';
import DistributorMarginCalc from '@/components/DistributorMarginCalc';
import DutyEstimator from '@/components/DutyEstimator';
import PalletVisualizer from '@/components/PalletVisualizer';
import CustomBlendBuilder from '@/components/CustomBlendBuilder';
import OemMockupStudio from '@/components/OemMockupStudio';
import Footer from '@/components/Footer';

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
        title="Export Landed Cost Calculator & Custom OEM Blend Builder | NutraGen"
        description="Calculate multi-currency FOB/CIF quotes, country import duties, 20ft FCL container utilization, and design custom private-label botanical blends."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="Export Pricing & OEM Formulation Workspace"
        title={t('quoteHeading')}
        subtitle="Benchmark live FOB/CIF container rates, simulate pharmacy margins, check destination customs duties, or design private-label pouches."
        stats={[
          { label: 'Export GST', value: '0% (LUT)' },
          { label: 'MOQ', value: '10 kg → FCL' },
          { label: 'Currencies', value: 'Live FX' },
          { label: 'Output', value: 'Proforma PDF' },
        ]}
      />
      <QuoteSteps />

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
