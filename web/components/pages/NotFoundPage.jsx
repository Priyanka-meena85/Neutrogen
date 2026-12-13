'use client';

import { Link } from '@/components/router-compat';
import { ArrowRight } from 'lucide-react';
import SeoHead from '@/components/SeoHead';

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-28 text-center">
      <SeoHead title="Page not found | NutraGen Agro Tech" description="This page could not be found." />
      <p className="font-heading text-6xl font-extrabold text-gold-gradient">404</p>
      <h1 className="mt-4 font-heading text-3xl font-extrabold text-forest">We could not find that page</h1>
      <p className="mt-3 text-sm text-charcoal-muted">The link may be old or mistyped. Try one of these instead.</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/products" className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-bold text-white">
          Browse products <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/" className="rounded-full border border-forest/20 px-6 py-3 text-sm font-bold text-forest">Home</Link>
        <Link to="/contact" className="rounded-full border border-forest/20 px-6 py-3 text-sm font-bold text-forest">Contact us</Link>
      </div>
    </main>
  );
}
