'use client';

import { useState } from 'react';
import { Link, NavLink } from '@/components/router-compat';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Globe,
  Languages,
  Menu,
  Package,
  ShoppingBag,
  ShoppingCart,
  UserCheck,
  X,
} from 'lucide-react';
import { CURRENCIES, useQuote } from '@/context/QuoteContext';
import { useCart } from '@/context/CartContext';
import { CATEGORIES, categoryIcon } from '@/lib/client/categories';
import InstallAppButton from './InstallAppButton';
import { LANGUAGES } from '@/lib/client/i18n';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileCats, setMobileCats] = useState(false);
  const {
    basket,
    setDrawerOpen,
    setSampleModalOpen,
    currency,
    setCurrency,
    lang,
    setLang,
    t,
  } = useQuote();
  const { items: cartItems, setCartOpen } = useCart();

  const NAV_LINKS = [
    { label: t('navProducts'), to: '/products' },
    { label: t('navProcess'), to: '/process' },
    { label: t('navQuality'), to: '/quality' },
    { label: 'About', to: '/about' },
    { label: t('navBlog'), to: '/blog' },
    { label: t('navContact'), to: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Tier 1: Executive Global Utility Strip */}
      <div className="hidden bg-forest text-cream lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
          <div className="ml-auto flex items-center gap-4 whitespace-nowrap">
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="inline-flex items-center gap-1 font-bold text-harvest transition hover:text-white"
            >
              <Package className="h-3.5 w-3.5" />
              <span>{t('ctaSampleKit')}</span>
            </button>

            <span className="text-white/20">|</span>

            <Link
              to="/buyer"
              className="inline-flex items-center gap-1 font-semibold text-cream/90 transition hover:text-white"
            >
              <UserCheck className="h-3.5 w-3.5 text-leaf" />
              <span>{t('navBuyer')}</span>
            </Link>

            <span className="text-white/20">|</span>

            <label className="inline-flex items-center gap-1 font-bold text-white">
              <Languages className="h-3.5 w-3.5 text-harvest" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select language"
                className="cursor-pointer bg-forest text-[11px] font-extrabold text-white outline-none"
              >
                {Object.values(LANGUAGES).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1 font-bold text-white">
              <Globe className="h-3.5 w-3.5 text-leaf" />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                aria-label="Select display currency"
                className="cursor-pointer bg-forest text-[11px] font-extrabold text-white outline-none"
              >
                {Object.keys(CURRENCIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Tier 2: Main Single-Line Sticky Navigation */}
      <div className="border-b border-forest/10 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex shrink-0 items-center gap-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest font-heading text-xl font-extrabold text-harvest shadow-soft transition-transform group-hover:scale-105">
              N
            </span>
            <div className="leading-tight whitespace-nowrap">
              <span className="block font-heading text-sm font-extrabold tracking-wide text-forest sm:text-base">
                NUTRAGEN AGRO TECH
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal-muted">
                PRIVATE LIMITED
              </span>
            </div>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden items-center gap-5 lg:flex xl:gap-6" aria-label="Primary Navigation">
            {NAV_LINKS.map((item) =>
              item.to === '/products' ? (
                <div
                  key={item.to}
                  className="relative"
                  onMouseEnter={() => setMegaOpen(true)}
                  onMouseLeave={() => setMegaOpen(false)}
                >
                  <NavLink
                    to="/products"
                    onClick={() => setMegaOpen(false)}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1 whitespace-nowrap py-1 text-sm font-semibold transition-colors ${
                        isActive ? 'text-harvest-dark' : 'text-charcoal hover:text-leaf'
                      }`
                    }
                  >
                    {item.label}
                    <ChevronDown className={`h-3.5 w-3.5 transition ${megaOpen ? 'rotate-180' : ''}`} />
                  </NavLink>
                  <AnimatePresence>
                    {megaOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute left-1/2 top-full z-50 w-[640px] -translate-x-1/2 pt-3"
                      >
                        <div className="gold-frame rounded-3xl bg-white p-4 shadow-elevated" style={{ background: '#fff' }}>
                          <div className="grid grid-cols-2 gap-1.5">
                            {CATEGORIES.map((c) => {
                              const Icon = categoryIcon(c);
                              return (
                                <Link
                                  key={c.slug}
                                  to={`/category/${c.slug}`}
                                  onClick={() => setMegaOpen(false)}
                                  className="group flex items-start gap-3 rounded-2xl p-3 transition hover:bg-cream"
                                >
                                  <span className="bg-emerald-rich flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#F1D98A] transition-transform group-hover:scale-110">
                                    <Icon className="h-5 w-5" />
                                  </span>
                                  <span>
                                    <span className="block text-sm font-extrabold text-forest group-hover:text-harvest-dark">{c.name}</span>
                                    <span className="block text-[11px] leading-snug text-charcoal-muted">{c.tagline}</span>
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                          <div className="mt-3 flex items-center justify-between rounded-2xl bg-cream px-4 py-2.5 text-xs font-bold">
                            <Link to="/categories" onClick={() => setMegaOpen(false)} className="text-forest hover:text-harvest-dark">
                              View all categories →
                            </Link>
                            <Link to="/products" onClick={() => setMegaOpen(false)} className="text-forest hover:text-harvest-dark">
                              Full catalogue &amp; compare →
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative whitespace-nowrap py-1 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-harvest after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-harvest'
                      : 'text-charcoal hover:text-leaf'
                  }`
                }
              >
                {item.label}
              </NavLink>
              )
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            <InstallAppButton />
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-forest/15 bg-white px-3.5 py-2 text-xs font-bold text-forest shadow-sm transition hover:border-leaf"
            >
              <ShoppingCart className="h-4 w-4 text-leaf" />
              <span className="hidden sm:inline">Cart</span>{' '}
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-leaf px-1.5 text-[11px] font-bold text-white">
                ({cartItems.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open quote basket"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-forest/15 bg-white px-3.5 py-2 text-xs font-bold text-forest shadow-sm transition hover:border-leaf"
            >
              <ShoppingBag className="h-4 w-4 text-harvest" />
              <span className="hidden sm:inline">Quote Bag</span>{' '}
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-forest px-1.5 text-[11px] font-bold text-white">
                ({basket.length})
              </span>
            </button>

            <Link
              to="/bulk-quote"
              className="hidden shrink-0 whitespace-nowrap rounded-full bg-gold-gradient px-5 py-2.5 text-xs font-extrabold text-forest-dark ring-1 ring-white/30 hover:brightness-110 shadow-soft transition hover:-translate-y-0.5 hover:bg-harvest-dark sm:inline-flex"
            >
              {t('ctaQuote')}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex items-center justify-center rounded-xl border border-forest/15 bg-white p-2 text-forest lg:hidden"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b border-forest/10 bg-cream lg:hidden"
          >
          <div className="px-4 py-4">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <div key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-bold ${
                    isActive ? 'bg-forest text-white' : 'text-charcoal hover:bg-forest/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
              {item.to === '/products' && (
                <div className="ml-3 mt-1">
                  <button type="button" onClick={() => setMobileCats((v) => !v)} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold text-harvest-dark">
                    Shop by category <ChevronDown className={`h-4 w-4 transition ${mobileCats ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileCats && (
                    <div className="grid gap-1 pb-1">
                      {CATEGORIES.map((c) => (
                        <Link key={c.slug} to={`/category/${c.slug}`} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-xs font-bold text-charcoal hover:bg-forest/5">
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-bold text-forest"
              >
                {Object.values(LANGUAGES).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.label})
                  </option>
                ))}
              </select>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-bold text-forest"
              >
                {Object.keys(CURRENCIES).map((c) => (
                  <option key={c} value={c}>
                    {CURRENCIES[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSampleModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-leaf/30 bg-leaf-light py-2.5 text-xs font-bold text-forest"
              >
                <Package className="h-3.5 w-3.5" />
                Sample Kit
              </button>
              <Link
                to="/buyer"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-forest/20 py-2.5 text-center text-xs font-bold text-forest"
              >
                Buyer Portal
              </Link>
            </div>
          </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
