'use client';

import { useEffect, useState } from 'react';
import { Package, Plane } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import ContactCards from '@/components/inner/ContactCards';
import PlantTourSection from '@/components/PlantTourSection';
import EnquiryForm from '@/components/EnquiryForm';
import FaqAccordion from '@/components/FaqAccordion';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

export default function ContactPage() {
  const { t, siteConfig, setSampleModalOpen } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);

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

  return (
    <main>
      <SeoHead
        title="Contact Export Desk & Order $99 R&D Sample Kit | NutraGen Agro Tech"
        description="Contact NutraGen Agro Tech for bulk organic botanical quotes, DHL Express R&D sample boxes, and private-label inquiries."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="Global Export Desk"
        title={t('contactHeading')}
        subtitle="Direct B2B trade support for USA, EU, UK, GCC, and APAC buyers, with a 4-hour response guarantee."
        stats={[
          { label: 'Response', value: '< 4 hrs' },
          { label: 'Regions', value: 'USA • EU • GCC' },
          { label: 'Samples', value: '$99 / 5 SKUs' },
          { label: 'MOQ', value: '10 kg' },
        ]}
      />
      <ContactCards siteConfig={siteConfig} />

      {/* Highlighted $99 Sample Kit Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-leaf/25 bg-leaf-light/60 p-7 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-harvest">
                <Plane className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-heading text-xl font-extrabold text-forest">
                  Need Lab Samples First? Order the 5-SKU R&amp;D Sample Box ($99 DHL)
                </h2>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Pick any 5 organic botanicals (250g each + HPLC/ICP-MS COAs). 100% fee credited
                  toward your first commercial order.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-harvest px-6 py-3 font-heading text-xs font-extrabold text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white"
            >
              <Package className="h-4 w-4" />
              Configure Sample Box
            </button>
          </div>
        </Reveal>
      </section>

      <Reveal><EnquiryForm products={products} /></Reveal>
      <Reveal><PlantTourSection /></Reveal>
      <Reveal><FaqAccordion /></Reveal>
      <Footer latestBlogs={blogs} />
    </main>
  );
}
