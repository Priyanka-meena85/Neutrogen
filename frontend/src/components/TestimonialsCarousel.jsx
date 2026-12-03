import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'Dr. Elena Rostova',
    role: 'Head of Formulation, BioVerde Naturals GmbH, Germany (EU Supplement Brand)',
    quote:
      'Neutrazine’s Organic Moringa and Ashwagandha Root Powder pass EU RASFF EtO-free and heavy-metal audits every single container. The emerald shade-dried color of their Moringa is unmatched.',
  },
  {
    name: 'Marcus Vance',
    role: 'VP Sourcing, TerraPulse Greens Co., Austin, TX (US Functional Beverage Brand)',
    quote:
      'Finding truly leaf-free Nagori Ashwagandha with verified >2.5% Withanolides and USDA NOP Transaction Certificates used to take months. Neutrazine delivers consistent 100-mesh lots on schedule.',
  },
  {
    name: 'Tariq Al-Mansoor',
    role: 'Managing Partner, Crescent Organic Trading LLC, Dubai (GCC Importer)',
    quote:
      'From Lakadong Organic Turmeric to Beetroot and Amla powders, their nitrogen-flushed 25kg cartons and batch traceability portal give our Gulf retail & wellness partners 100% confidence.',
  },
  {
    name: 'Ananya Deshpande',
    role: 'Founder, VedaRoot Clean Nutrition, Mumbai (D2C & Export Brand)',
    quote:
      'We scaled from 50kg trial bags to private-label 500g stand-up pouches with Neutrazine. Zero caking, clean lab COAs, and responsive export documentation support.',
  },
];

export default function TestimonialsCarousel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % TESTIMONIALS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = TESTIMONIALS[index];

  return (
    <section className="bg-cream-warm/60 py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
            Global Partner Stories
          </span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
            Trusted by Supplement, Beverage &amp; Organic Export Brands
          </h2>
        </div>

        <div className="relative mt-10 rounded-3xl border border-forest/10 bg-white p-8 shadow-elevated sm:p-12">
          <Quote className="h-10 w-10 text-harvest/30" />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.name}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.3 }}
              className="mt-4"
            >
              <div className="flex gap-1 text-harvest">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-harvest" />
                ))}
              </div>
              <p className="mt-4 font-heading text-lg font-semibold leading-relaxed text-forest sm:text-2xl">
                “{current.quote}”
              </p>
              <div className="mt-6">
                <div className="font-heading text-base font-extrabold text-charcoal">
                  {current.name}
                </div>
                <div className="text-xs font-semibold text-leaf">{current.role}</div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between border-t border-forest/10 pt-5">
            <div className="flex gap-2">
              {TESTIMONIALS.map((t, idx) => (
                <button
                  key={t.name}
                  type="button"
                  aria-label={`Show testimonial from ${t.name}`}
                  onClick={() => setIndex(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === index ? 'w-8 bg-harvest' : 'w-2.5 bg-forest/20'
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() => setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
                className="rounded-full border border-forest/15 p-2 text-forest transition hover:bg-forest hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => setIndex((i) => (i + 1) % TESTIMONIALS.length)}
                className="rounded-full border border-forest/15 p-2 text-forest transition hover:bg-forest hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
