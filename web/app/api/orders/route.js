import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { orderSchema } from '@/lib/validators/schemas';
import { submissionRateLimit, tooManyRequests, readJsonBody } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { createWithUniqueCode } from '@/lib/utils/codes';
import { packGrams, retailPriceInr } from '@/lib/utils/retailPricing';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid order', issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { items, ...buyer } = parsed.data;

  const lineItems = [];
  for (const it of items) {
    const product = await db.products.findById(it.productId);
    if (!product) {
      return NextResponse.json({ error: 'One of the items in your cart is no longer available.' }, { status: 400 });
    }
    if (product.needsReview) {
      return NextResponse.json(
        { error: `${product.name} is not yet available for direct purchase — please request a quote instead.` },
        { status: 400 }
      );
    }
    if (product.inStock === false) {
      return NextResponse.json({ error: `${product.name} is currently out of stock.` }, { status: 400 });
    }
    const grams = packGrams(it.packLabel);
    if (!grams || !(product.packagingOptions || []).includes(it.packLabel)) {
      return NextResponse.json({ error: `${product.name}: invalid pack size selected.` }, { status: 400 });
    }
    const unitPriceInr = retailPriceInr(product.pricePerKg, grams);
    const qty = it.qty;
    lineItems.push({
      productId: String(product._id),
      slug: product.slug,
      name: product.name,
      image: product.image,
      packLabel: it.packLabel,
      grams,
      qty,
      unitPriceInr,
      lineTotalInr: unitPriceInr * qty,
    });
  }

  const subtotalInr = lineItems.reduce((sum, i) => sum + i.lineTotalInr, 0);
  const shippingInr = subtotalInr >= 999 ? 0 : 79;
  const totalInr = subtotalInr + shippingInr;

  const created = await createWithUniqueCode(db.orders, 'orderCode', 'NZO', () => ({
    ...buyer,
    items: lineItems,
    subtotalInr,
    shippingInr,
    totalInr,
    paymentStatus: 'Pending',
    status: 'Placed',
  }));

  dispatchExportNotification('NEW_ORDER', created);
  emitAdminEvent('NEW_ORDER', `New retail order ${created.orderCode} (₹${totalInr})`, created);

  return NextResponse.json({ message: 'Order created', orderCode: created.orderCode, order: created }, { status: 201 });
}
