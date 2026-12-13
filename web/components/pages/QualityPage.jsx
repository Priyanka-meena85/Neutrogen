'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import TrustStrip from '@/components/inner/TrustStrip';
import QualityVault from '@/components/inner/QualityVault';
import FarmAndQuality from '@/components/FarmAndQuality';
import ExportCorridorMap from '@/components/ExportCorridorMap';
import { CatalogueDownload, RegistrationsStrip } from '@/components/TrustDocs';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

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
        title="USDA/EU Organic Compliance Vault & Batch Traceability | NutraGen"
        description="Verify batch COA codes, inspect global sea/air transit corridors, and download USDA NOP, EU TRACES TC, Halal, and APEDA compliance dossiers."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="Quality Assurance & Export Logistics"
        title={t('qualityHeading')}
        subtitle="Download port-clearance dossiers, verify live batch COA records, and explore sea/air delivery corridors worldwide."
        stats={[
          { label: 'Testing', value: 'Every batch' },
          { label: 'Lab standard', value: 'ISO-17025' },
          { label: 'Documents', value: 'TC • COA • Phyto' },
          { label: 'Traceability', value: 'Farm to port' },
        ]}
      />
      <TrustStrip />

      <Reveal><RegistrationsStrip /></Reveal>
      <Reveal><QualityVault /></Reveal>
      <Reveal><FarmAndQuality /></Reveal>
      <Reveal><CatalogueDownload /></Reveal>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <Reveal><ExportCorridorMap /></Reveal>
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
