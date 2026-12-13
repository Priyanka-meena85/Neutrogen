'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import TrustStrip from '@/components/inner/TrustStrip';
import ProcessInsights from '@/components/inner/ProcessInsights';
import ProcessStepper from '@/components/ProcessStepper';
import ShadeDrySlider from '@/components/ShadeDrySlider';
import WhyNeutrazine from '@/components/WhyNeutrazine';
import YieldCalculator from '@/components/home/YieldCalculator';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

export default function ProcessPage() {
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
        title="8-Stage Organic Dehydration & EtO-Free Steam Sterilization | NutraGen"
        description="Inside NutraGen Agro Tech's shade-drying chambers, EtO-free steam sterilization, cryo-milling, and HPLC/ICP-MS quality control pipeline."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="Manufacturing & Phytochemistry"
        title={t('processHeading')}
        subtitle="Engineered to preserve delicate chlorophyll, Withanolides, and Curcuminoids while eliminating microbes without chemical Ethylene Oxide (EtO)."
        stats={[
          { label: 'Stages', value: '8' },
          { label: 'Drying temp', value: '< 42°C' },
          { label: 'Sterilization', value: 'EtO-Free' },
          { label: 'Testing', value: 'Per batch' },
        ]}
      />
      <TrustStrip />

      <Reveal><ProcessStepper /></Reveal>
      <Reveal><ProcessInsights /></Reveal>
      <Reveal><ShadeDrySlider /></Reveal>
      <Reveal><YieldCalculator /></Reveal>
      <Reveal><WhyNeutrazine /></Reveal>
      <Footer latestBlogs={blogs} />
    </main>
  );
}
