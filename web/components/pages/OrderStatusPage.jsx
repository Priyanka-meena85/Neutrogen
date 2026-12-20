'use client';

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from '@/components/router-compat';
import { CheckCircle2, Package, XCircle } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';
import { formatInr } from '@/lib/client/retailPricing';
import { useCart } from '@/context/CartContext';
import SeoHead from '@/components/SeoHead';
import SmartImage from '@/components/SmartImage';

export default function OrderStatusPage({ outcome }) {
  const [params] = useSearchParams();
  const code = params.get('code') || '';
  const email = params.get('email') || '';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const { clearCart } = useCart();

  useEffect(() => {
    if (!code || !email) {
      setLoading(false);
      return;
    }
    apiRequest(`/api/orders/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`)
      .then((res) => {
        setOrder(res.order);
        if (res.order?.paymentStatus === 'Paid') {
          clearCart();
          trackEvent('purchase', {
            transaction_id: code,
            value: res.order.totalInr,
            currency: 'INR',
            items: (res.order.items || []).map((item) => ({
              item_id: item.productId,
              item_name: item.name,
              quantity: item.qty,
            })),
          });
        }
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [clearCart, code, email]);

  // Trust the actual order state once it's loaded, not just which route the gateway
  // redirected to — a stale/forged redirect must not be able to claim a payment succeeded.
  const isSuccess = order ? order.paymentStatus === 'Paid' : outcome === 'success';

  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center">
      <SeoHead
        title={isSuccess ? 'Order Confirmed | NutraGen Agro Tech' : 'Payment Failed | NutraGen Agro Tech'}
        description="Retail order status."
      />
      {loading ? (
        <p className="text-sm font-semibold text-forest">Checking order status...</p>
      ) : isSuccess ? (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-leaf-light text-leaf">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-forest sm:text-3xl">Order Confirmed!</h1>
          {code && (
            <p className="mt-1 text-sm text-charcoal-muted">
              Order ID: <span className="font-bold text-harvest-dark">{code}</span>
            </p>
          )}
          {order && (
            <div className="mt-6 space-y-3 rounded-3xl border border-forest/10 bg-white p-5 text-left shadow-soft">
              {order.items.map((item) => (
                <div key={`${item.productId}-${item.packLabel}`} className="flex items-center gap-3">
                  <SmartImage src={item.image} alt={item.name} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-forest">{item.name}</div>
                    <div className="text-[11px] text-charcoal-muted">
                      {item.packLabel} × {item.qty}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-forest">{formatInr(item.lineTotalInr)}</div>
                </div>
              ))}
              <div className="flex justify-between border-t border-forest/10 pt-2.5 text-sm font-extrabold text-forest">
                <span>Total Paid</span>
                <span>{formatInr(order.totalInr)}</span>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs text-charcoal-muted">
            <strong>What happens next:</strong> your order is packed and dispatched within 3–5 business days. A
            confirmation has been sent to your email.
          </p>
          <Link to="/products" className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white">
            <Package className="h-4 w-4" />
            Continue Shopping
          </Link>
        </>
      ) : (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
            <XCircle className="h-9 w-9" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-forest sm:text-3xl">Payment Failed</h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            {code ? (
              <>
                Order <span className="font-bold text-harvest-dark">{code}</span> was not paid — no amount was
                deducted. You can try again or use a different payment method.
              </>
            ) : (
              'Your payment could not be completed. No amount was deducted.'
            )}
          </p>
          <Link to="/checkout" className="mt-6 inline-flex items-center gap-2 rounded-full bg-harvest px-6 py-3 text-xs font-bold text-forest-dark">
            Try Again
          </Link>
        </>
      )}
    </main>
  );
}
