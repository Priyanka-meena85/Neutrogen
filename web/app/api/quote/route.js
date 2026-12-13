import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { quoteSchema } from '@/lib/validators/schemas';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { getFxRates } from '@/lib/services/fxService';
import { generateProformaPdfBuffer } from '@/lib/services/pdfService';
import { generateCode } from '@/lib/utils/codes';

const PACKAGING_MULTIPLIER = {
  '200g': 1.18,
  '500g': 1.12,
  '1kg': 1.06,
  '5kg': 1.02,
  '25kg Bulk': 1.0,
};

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await request.json().catch(() => ({}));
  const turnstileError = await verifyTurnstileIfEnabled(
    body?.turnstileToken || body?.['cf-turnstile-response'],
    clientIp(request)
  );
  if (turnstileError) return turnstileError;

  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid quote request', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { companyName, contactName, email, phone, destination, incoterm, packaging, currency, items, notes } =
    parsed.data;

  const [allProducts, fx, buyerAccount] = await Promise.all([
    db.products.find({}),
    getFxRates(),
    db.buyerUsers.findOne({ email: email.toLowerCase() }),
  ]);
  const contractDiscountPct = Math.min(35, Math.max(0, Number(buyerAccount?.contractDiscountPct || 0)));
  const contractMult = 1 - contractDiscountPct / 100;
  const productMap = new Map(allProducts.map((p) => [String(p._id), p]));

  const hasUnpricedItems = items.some((i) => productMap.get(String(i.productId))?.needsReview);

  const resolvedItems = [];
  let subtotalInr = 0;
  let totalKg = 0;
  let estimatedFreshCostInr = 0;

  const packMult = PACKAGING_MULTIPLIER[packaging] ?? 1.0;

  for (const item of items) {
    const product = productMap.get(String(item.productId));
    if (!product) {
      return NextResponse.json({ error: `Unknown product ID: ${item.productId}` }, { status: 400 });
    }
    const matchedGrade = (product.gradeOptions || []).find((g) => g.name === item.grade);
    const gradeMult = matchedGrade?.multiplier || 1.0;
    const tierDiscount =
      item.quantityKg >= 1000 ? 0.88 : item.quantityKg >= 500 ? 0.92 : item.quantityKg >= 100 ? 0.96 : 1.0;

    const unitPriceInr = Math.round(product.pricePerKg * gradeMult * packMult * tierDiscount * contractMult);
    const lineTotalInr = Math.round(unitPriceInr * item.quantityKg);
    subtotalInr += lineTotalInr;
    totalKg += item.quantityKg;
    const freshKgEquivalent = item.quantityKg * (product.freshEquivalentFactor || 8);
    estimatedFreshCostInr += Math.round(freshKgEquivalent * 42);

    resolvedItems.push({
      productId: String(product._id),
      productName: product.name,
      form: product.form,
      grade: matchedGrade?.name || item.grade || 'Raw Organic Powder',
      quantityKg: item.quantityKg,
      unitPriceInr,
      lineTotalInr,
    });
  }

  const gstRate = destination === 'Export' ? 0 : 0.05;
  const gstInr = Math.round(subtotalInr * gstRate);
  const shippingInr =
    destination === 'Export' ? Math.max(12500, Math.round(totalKg * 55)) : Math.max(1200, Math.round(totalKg * 14));
  const totalEstimatedInr = subtotalInr + gstInr + shippingInr;
  const savingsVsFreshInr = Math.max(0, estimatedFreshCostInr - subtotalInr);
  const deliveryTimeline =
    destination === 'Export' ? `10–14 Business Days (${incoterm})` : '3–5 Business Days Pan-India Dispatch';

  const fxRate = fx.rates[currency] || 1;
  const quoteCode = generateCode('NZQ');
  const created = await db.quotes.create({
    quoteCode,
    companyName,
    contactName,
    email,
    phone,
    destination,
    incoterm,
    packaging,
    currency,
    fxRate,
    contractDiscountPct,
    items: resolvedItems,
    subtotalInr,
    gstInr,
    shippingInr,
    totalEstimatedInr,
    savingsVsFreshInr,
    deliveryTimeline,
    notes: hasUnpricedItems
      ? `${notes ? `${notes}\n` : ''}[Indicative only: one or more items are priced on request - export desk will confirm final pricing.]`
      : notes,
    status: 'Pending',
  });

  const proformaBuffer = await generateProformaPdfBuffer(created).catch(() => null);
  dispatchExportNotification(
    'NEW_QUOTE',
    created,
    proformaBuffer ? [{ filename: `NutraGen-Proforma-${created.quoteCode}.pdf`, content: proformaBuffer }] : []
  );
  emitAdminEvent('NEW_QUOTE', `New Quote ${created.quoteCode} (${created.companyName})`, created);

  return NextResponse.json(
    { message: 'Bulk quote request submitted successfully.', quoteCode: created.quoteCode, quote: created },
    { status: 201 }
  );
}
