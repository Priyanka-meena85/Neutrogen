import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import Hero from '../components/Hero';
import TrustMarquee from '../components/TrustMarquee';
import { HomeCategories, HomeCertifications, HomeClosingCta, HomeJourney, HomeLaunch, HomeStats } from '../components/home/HomeSections';
import YieldCalculator from '../components/home/YieldCalculator';

const WhyNeutrazine = lazy(() => import('../components/WhyNeutrazine'));
const ProductCatalog = lazy(() => import('../components/ProductCatalog'));
const QuoteCalculator = lazy(() => import('../components/QuoteCalculator'));
const ProcessStepper = lazy(() => import('../components/ProcessStepper'));
const FarmAndQuality = lazy(() => import('../components/FarmAndQuality'));
const ExportCorridorMap = lazy(() => import('../components/ExportCorridorMap'));
const HomeBlogsSection = lazy(() => import('../components/HomeBlogsSection'));
const FaqAccordion = lazy(() => import('../components/FaqAccordion'));
const EnquiryForm = lazy(() => import('../components/EnquiryForm'));
const SmartFobBanner = lazy(() => import('../components/SmartFobBanner'));
const Footer = lazy(() => import('../components/Footer'));

export default function HomePage() {
  const { siteConfig } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/products').catch(() => ({ products: [] })),
      apiRequest('/api/blogs?limit=12').catch(() => ({ blogs: [] })),
    ]).then(([prodRes, blogRes]) => {
      setProducts(prodRes.products || []);
      setBlogs(blogRes.blogs || []);
      setLoadingProducts(false);
    });
  }, []);

  const pageSchemas = useMemo(() => {
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Neutrazine Agrotec Private Limited',
        url: siteUrl,
        slogan: 'Preserving Nature. Delivering Quality.',
        description: siteConfig.siteDescription,
        email: siteConfig.contactEmail,
        telephone: siteConfig.contactPhone,
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteConfig.officeAddress,
          addressCountry: 'IN',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Are your Moringa, Ashwagandha & Turmeric powders USDA and EU Organic compliant?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Neutrazine Agrotec sources from NPOP, USDA NOP, and EU Organic audited contract farms and provides Transaction Certificates (TRACES TC), Phytosanitary, COO, and EtO-Free declarations.',
            },
          },
          {
            '@type': 'Question',
            name: 'What is your Minimum Order Quantity (MOQ) and can we order Air-Freight samples?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Standard bulk MOQ starts at 25 kg to 50 kg per SKU, and international buyers can order a 5-SKU R&D Sample Kit via DHL Express.',
            },
          },
        ],
      },
    ];
  }, [siteConfig]);

  return (
    <main>
      <SeoHead
        title={siteConfig.siteTitle}
        description={siteConfig.siteDescription}
        ogImage={siteConfig.defaultOgImage}
        gscVerificationCode={siteConfig.gscVerificationCode}
        bingVerificationCode={siteConfig.bingVerificationCode}
        schema={pageSchemas}
      />
      <Hero />
      <TrustMarquee />
      <HomeStats />
      <HomeCategories />
      <HomeLaunch />

      <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-forest">Loading catalogue...</div>}>
        <WhyNeutrazine />
        <HomeCertifications />
        <ProductCatalog products={products} loading={loadingProducts} />
        <div className="mx-auto max-w-7xl px-4 pb-6 text-center sm:px-6 lg:px-8">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-6 py-3 font-heading text-xs font-extrabold text-forest shadow-sm transition hover:border-leaf hover:text-leaf"
          >
            Open Dedicated Catalogue &amp; Compare Matrix
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <YieldCalculator />
        <QuoteCalculator products={products} />
        <div className="mx-auto max-w-7xl px-4 pb-10 text-center sm:px-6 lg:px-8">
          <Link
            to="/bulk-quote"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 font-heading text-xs font-extrabold text-white shadow-soft transition hover:bg-forest-light"
          >
            Open Customs Duty Estimator &amp; Custom OEM Blend Builder
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <HomeJourney />
        <ProcessStepper />
        <FarmAndQuality />
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <ExportCorridorMap />
        </section>
        <HomeBlogsSection blogs={blogs} />
        <FaqAccordion />
        <EnquiryForm products={products} />
        <HomeClosingCta />
        <SmartFobBanner />
        <Footer latestBlogs={blogs} />
      </Suspense>
    </main>
  );
}
