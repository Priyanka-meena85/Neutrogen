'use client';

import { useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowLeft, Lock, ShieldCheck, ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';
import { formatInr } from '@/lib/client/retailPricing';
import SeoHead from '@/components/SeoHead';
import SmartImage from '@/components/SmartImage';

// Shown only to browsers whose locale region isn't India, since the checkout always charges in INR.
function isLikelyIndianBrowser() {
  try {
    const region = (navigator.language || 'en-IN').split('-')[1] || '';
    return region.toUpperCase() === 'IN';
  } catch {
    return true;
  }
}

const EMPTY_FORM = {
  buyerName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};

export default function CheckoutPage() {
  const { items, subtotalInr, shippingInr, totalInr, clearCart } = useCart();
  const [showCurrencyNote] = useState(() => !isLikelyIndianBrowser());
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setError('');
    trackEvent('begin_checkout', { currency: 'INR', value: totalInr, items: items.map((i) => ({ item_id: i.productId, quantity: i.qty })) });
    try {
      const orderRes = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          ...form,
          items: items.map((i) => ({ productId: i.productId, packLabel: i.packLabel, qty: i.qty })),
        },
      });
      const { orderCode } = orderRes;

      const payRes = await apiRequest('/api/payments/payu/initiate', {
        method: 'POST',
        body: { orderCode, email: form.email },
      });

      if (payRes.mode === 'instant-verified') {
        // Already confirmed paid server-side, so it's safe to clear now.
        clearCart();
        window.location.href = payRes.redirectUrl;
        return;
      }

      // Real PayU redirect: don't clear the cart yet — if the payment fails, the buyer lands
      // back on /checkout and should still have their items. OrderStatusPage clears it once
      // the order is confirmed Paid.
      // Hand off to PayU's hosted checkout page via a real form POST (hash-signed server-side).
      const payuForm = document.createElement('form');
      payuForm.method = 'POST';
      payuForm.action = payRes.action;
      for (const [key, value] of Object.entries(payRes.params)) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value;
        payuForm.appendChild(input);
      }
      document.body.appendChild(payuForm);
      payuForm.submit();
    } catch (err) {
      setError(err.message || 'Could not start checkout. Please try again.');
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <SeoHead title="Checkout | NutraGen Agro Tech" description="Complete your retail order." />
        <ShoppingCart className="mx-auto h-10 w-10 text-forest/35" />
        <h1 className="mt-4 font-heading text-2xl font-extrabold text-forest">Your cart is empty</h1>
        <p className="mt-2 text-sm text-charcoal-muted">Add a retail pack from any product page to check out.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Products
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="Checkout | NutraGen Agro Tech" description="Complete your retail order with UPI, card or netbanking." />
      <h1 className="font-heading text-2xl font-extrabold text-forest sm:text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-charcoal-muted">Retail orders are packed, dispatched and charged in INR.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
          {error && (
            <div role="alert" aria-live="assertive" className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <h2 className="font-heading text-sm font-extrabold text-forest">Shipping Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="sr-only">Full Name</label>
              <input
                id="co-name"
                required
                placeholder="Full Name *"
                value={form.buyerName}
                onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label htmlFor="co-email" className="sr-only">Email</label>
              <input
                id="co-email"
                required
                type="email"
                placeholder="Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label htmlFor="co-phone" className="sr-only">Phone</label>
              <input
                id="co-phone"
                required
                placeholder="Phone *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label htmlFor="co-pincode" className="sr-only">PIN Code</label>
              <input
                id="co-pincode"
                required
                placeholder="PIN Code *"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
          </div>
          <div>
            <label htmlFor="co-address" className="sr-only">Address</label>
            <input
              id="co-address"
              required
              placeholder="Full Address *"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="co-city" className="sr-only">City</label>
              <input
                id="co-city"
                required
                placeholder="City *"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label htmlFor="co-state" className="sr-only">State</label>
              <input
                id="co-state"
                required
                placeholder="State *"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label htmlFor="co-country" className="sr-only">Country</label>
              <input
                id="co-country"
                required
                placeholder="Country *"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-leaf"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Redirecting to payment...' : `Pay ${formatInr(totalInr)} via UPI / Card`}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-leaf" />
            Secured by PayU — UPI, debit/credit cards &amp; netbanking
          </p>
          <p className="text-center text-[11px] text-charcoal-muted">
            Free cancellation before dispatch. See our{' '}
            <Link to="/shipping-returns" className="font-bold text-forest underline">Shipping &amp; Returns policy</Link>.
          </p>
        </form>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-soft">
            <h2 className="font-heading text-sm font-extrabold text-forest">Order Summary</h2>
            <div className="mt-3 space-y-3">
              {items.map((item) => (
                <div key={`${item.productId}-${item.packLabel}`} className="flex items-center gap-3">
                  <SmartImage src={item.image} alt={item.name} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-forest">{item.name}</div>
                    <div className="text-[11px] text-charcoal-muted">
                      {item.packLabel} × {item.qty}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-forest">{formatInr(item.unitPriceInr * item.qty)}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-forest/10 pt-3 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <strong>{formatInr(subtotalInr)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <strong>{shippingInr === 0 ? 'FREE' : formatInr(shippingInr)}</strong>
              </div>
              <div className="flex justify-between border-t border-forest/10 pt-1.5 text-sm text-forest">
                <span>Total</span>
                <strong>{formatInr(totalInr)}</strong>
              </div>
              {showCurrencyNote && (
                <p className="pt-1 text-[10px] leading-snug text-charcoal-muted">
                  All prices are charged in Indian Rupees (INR). Your card or bank will convert this to your local currency at checkout.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
