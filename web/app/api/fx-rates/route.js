import { NextResponse } from 'next/server';
import { getFxRates } from '@/lib/services/fxService';

export async function GET() {
  try {
    const fx = await getFxRates();
    return NextResponse.json({
      base: 'INR',
      rates: fx.rates,
      updatedAt: fx.updatedAt,
      source: fx.source,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to fetch exchange rates' }, { status: 500 });
  }
}
