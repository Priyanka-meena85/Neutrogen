const FALLBACK_RATES = {
  INR: 1,
  USD: 0.0119,
  EUR: 0.011,
  AED: 0.0437,
  GBP: 0.0094,
};

let cached = {
  rates: { ...FALLBACK_RATES },
  updatedAt: new Date().toISOString(),
  source: 'reference-baseline',
  expiresAt: 0,
};

export async function getFxRates() {
  const now = Date.now();
  if (cached.expiresAt > now) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    let res;
    try {
      res = await fetch('https://open.er-api.com/v6/latest/INR', {
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.ok) {
      const json = await res.json();
      if (json?.rates?.USD && json?.rates?.EUR && json?.rates?.AED && json?.rates?.GBP) {
        cached = {
          rates: {
            INR: 1,
            USD: Number(json.rates.USD.toFixed(6)),
            EUR: Number(json.rates.EUR.toFixed(6)),
            AED: Number(json.rates.AED.toFixed(6)),
            GBP: Number(json.rates.GBP.toFixed(6)),
          },
          updatedAt: new Date().toISOString(),
          source: 'live-exchange-rate-api',
          expiresAt: now + 12 * 60 * 60 * 1000,
        };
        return cached;
      }
    }
  } catch {
    // Graceful offline / sandbox fallback
  }

  cached = {
    ...cached,
    expiresAt: now + 30 * 60 * 1000,
  };
  return cached;
}

export function formatCurrencyAmount(inrAmount, currency = 'USD', rates = FALLBACK_RATES) {
  const code = Object.hasOwn(rates, currency) ? currency : 'USD';
  const rate = rates[code] || 1;
  const converted = Number(inrAmount || 0) * rate;
  const symbolMap = { INR: 'INR ', USD: '$', EUR: 'EUR ', AED: 'AED ', GBP: 'GBP ' };
  const formatted =
    code === 'INR'
      ? Math.round(converted).toLocaleString('en-IN')
      : converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbolMap[code]}${formatted}`;
}
