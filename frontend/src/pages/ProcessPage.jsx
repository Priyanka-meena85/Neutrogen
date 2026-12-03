import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import ProcessStepper from '../components/ProcessStepper';
import ShadeDrySlider from '../components/ShadeDrySlider';
import WhyNeutrazine from '../components/WhyNeutrazine';
import Footer from '../components/Footer';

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
        title="8-Stage Organic Dehydration & EtO-Free Steam Sterilization | Neutrazine"
        description="Inside Neutrazine Agrotec's shade-drying chambers, EtO-free steam sterilization, cryo-milling, and HPLC/ICP-MS quality control pipeline."
        ogImage={siteConfig.defaultOgImage}
      />

      <section className="bg-gradient-to-br from-forest to-forest-dark py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest">
            Manufacturing &amp; Phytochemistry
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-5xl">
            {t('processHeading')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-cream/85 sm:text-base">
            Engineered to preserve delicate chlorophyll, Withanolides, and Curcuminoids while
            eliminating microbes without chemical Ethylene Oxide (EtO).
          </p>
        </div>
      </section>

      <ProcessStepper />
      <ShadeDrySlider />
      <WhyNeutrazine />
      <Footer latestBlogs={blogs} />
    </main>
  );
}
