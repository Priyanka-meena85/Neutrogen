import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import FarmAndQuality from '../components/FarmAndQuality';
import ExportCorridorMap from '../components/ExportCorridorMap';
import Footer from '../components/Footer';

export default function QualityPage() {
  const { t, siteConfig } = useQuote();
  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    apiRequest('/api/blogs?limit=3')
      .then((res) => setBlogs(res.blogs || []))
      .catch(() => {});
  }, []);

  return (
    <main>
      <SeoHead
        title="USDA/EU Organic Compliance Vault & Batch Traceability | Neutrazine"
        description="Verify batch COA codes, inspect global sea/air transit corridors, and download USDA NOP, EU TRACES TC, Halal, and APEDA compliance dossiers."
        ogImage={siteConfig.defaultOgImage}
      />

      <section className="bg-gradient-to-br from-forest to-forest-dark py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest">
            Quality Assurance &amp; Export Logistics
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-5xl">
            {t('qualityHeading')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-cream/85 sm:text-base">
            Download port-clearance dossiers, verify live batch COA records, and explore sea/air
            delivery corridors worldwide.
          </p>
        </div>
      </section>

      <FarmAndQuality />

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <ExportCorridorMap />
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
