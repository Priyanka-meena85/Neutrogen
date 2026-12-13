import { Suspense } from 'react';
import OrderStatusPageWithOutcome from '@/components/pages/OrderStatusPage';

export default function OrderFailedPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl px-4 py-20 text-center text-sm font-semibold text-forest">Checking order status...</main>}>
      <OrderStatusPageWithOutcome outcome="failed" />
    </Suspense>
  );
}
