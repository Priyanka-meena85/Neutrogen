'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest, clearLegacyStoredTokens } from '../lib/client/api';
import { LANGUAGES, TRANSLATIONS } from '../lib/client/i18n';

const QuoteContext = createContext(null);

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', rateFromInr: 0.0119, label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', rateFromInr: 0.011, label: 'EUR (€)' },
  AED: { code: 'AED', symbol: 'AED ', rateFromInr: 0.0437, label: 'AED' },
  GBP: { code: 'GBP', symbol: '£', rateFromInr: 0.0094, label: 'GBP (£)' },
  INR: { code: 'INR', symbol: '₹', rateFromInr: 1, label: 'INR (₹)' },
};

export const BUYER_TOKEN_KEY = 'nz_buyer_jwt_token';

export function QuoteProvider({ children }) {
  const [basket, setBasket] = useState([]);
  const [compareList, setCompareList] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [lang, setLang] = useState('en');
  const [toast, setToast] = useState(null);
  // Memory-only state; persistent auth relies exclusively on HttpOnly cookies (no localStorage JWT)
  const [buyerToken, setBuyerTokenState] = useState('');
  const [fxRates, setFxRates] = useState({
    INR: 1,
    USD: 0.0119,
    EUR: 0.011,
    AED: 0.0437,
    GBP: 0.0094,
  });

  const [siteConfig, setSiteConfig] = useState({
    siteTitle: 'NutraGen Agro Tech Private Limited | Organic Moringa, Ashwagandha & Safed Musli',
    siteDescription:
      'Preserving Nature. Delivering Quality. From Farm to Wellness. Certified Indian manufacturer & exporter of Organic Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder & Safed Musli Powder — serving B2B importers across the USA, UK, Europe, UAE and Africa, plus direct retail orders across India.',
    defaultOgImage: '',
    googleAnalyticsId: '',
    gscVerificationCode: '',
    bingVerificationCode: '',
    contactPhone: '+91 79845 07975',
    contactEmail: 'exports@nutragenagrotech.com',
    whatsappNumber: '917984507975',
    manufacturingAddress: '96, Main Choraha, Raipuria, Pali, Rajasthan, India',
    corporateAddress:
      '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
    officeAddress:
      '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
    gstPlaceholder: '27AABCN0000A1Z5 (Placeholder)',
    cinPlaceholder: 'U15100MH2026PTC000000 (Placeholder)',
  });

  const showToast = (message) => {
    setToast({ id: Date.now(), message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    clearLegacyStoredTokens();
    apiRequest('/api/seo/public')
      .then((data) => {
        if (data) setSiteConfig((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {});

    apiRequest('/api/fx-rates')
      .then((res) => {
        if (res?.rates) setFxRates((prev) => ({ ...prev, ...res.rates }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const langCfg = LANGUAGES[lang] || LANGUAGES.en;
    document.documentElement.lang = langCfg.code;
    document.documentElement.dir = langCfg.dir;
  }, [lang]);

  const setBuyerToken = (tok) => {
    setBuyerTokenState(tok || '');
  };

  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;

  const formatPrice = (inrAmount, decimals = 2) => {
    const cfg = CURRENCIES[currency] || CURRENCIES.USD;
    const rate = fxRates[currency] || cfg.rateFromInr;
    const val = Number(inrAmount || 0) * rate;
    if (currency === 'INR') {
      return `₹${Math.round(val).toLocaleString('en-IN')}`;
    }
    return `${cfg.symbol}${val.toLocaleString('en-US', {
      minimumFractionDigits: val < 100 ? decimals : 0,
      maximumFractionDigits: val < 100 ? decimals : 0,
    })}`;
  };

  const addToBasket = (product, quantityKg, gradeObj) => {
    const qty = Math.max(product.moqKg || 25, Number(quantityKg) || product.moqKg || 50);
    const chosenGrade =
      gradeObj ||
      (product.gradeOptions && product.gradeOptions[0]) || {
        name: 'Raw Organic Powder',
        multiplier: 1.0,
      };

    setBasket((prev) => {
      const idx = prev.findIndex(
        (item) => item.product._id === product._id && item.grade === chosenGrade.name
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantityKg: next[idx].quantityKg + qty };
        return next;
      }
      return [
        ...prev,
        {
          product,
          quantityKg: qty,
          grade: chosenGrade.name,
          gradeMultiplier: chosenGrade.multiplier || 1.0,
        },
      ];
    });
    showToast(`Added ${qty} kg ${product.name} to Quote Bag`);
    setDrawerOpen(true);
  };

  const reorderQuoteItems = (quoteItems, productsList) => {
    const prodMap = new Map(productsList.map((p) => [String(p._id), p]));
    const added = [];
    for (const qItem of quoteItems || []) {
      const prod = prodMap.get(String(qItem.productId));
      if (!prod) continue;
      const matchedGrade = (prod.gradeOptions || []).find((g) => g.name === qItem.grade) || {
        name: qItem.grade || 'Raw Organic Powder',
        multiplier: 1.0,
      };
      added.push({
        product: prod,
        quantityKg: qItem.quantityKg || prod.moqKg,
        grade: matchedGrade.name,
        gradeMultiplier: matchedGrade.multiplier || 1.0,
      });
    }
    if (added.length > 0) {
      setBasket(added);
      showToast(`Loaded ${added.length} item(s) for 1-Click Reorder`);
      setDrawerOpen(true);
    }
  };

  const updateItemQty = (productId, grade, quantityKg) => {
    const qty = Math.max(10, Number(quantityKg) || 10);
    setBasket((prev) =>
      prev.map((item) =>
        item.product._id === productId && item.grade === grade ? { ...item, quantityKg: qty } : item
      )
    );
  };

  const removeFromBasket = (productId, grade) => {
    setBasket((prev) =>
      prev.filter((item) => !(item.product._id === productId && item.grade === grade))
    );
  };

  const clearBasket = () => setBasket([]);

  const toggleCompare = (product) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p._id === product._id);
      if (exists) {
        showToast(`Removed ${product.name} from comparison`);
        return prev.filter((p) => p._id !== product._id);
      }
      showToast(`Added ${product.name} to Compare Matrix`);
      if (prev.length >= 3) return [...prev.slice(1), product];
      return [...prev, product];
    });
  };

  const clearCompare = () => setCompareList([]);

  return (
    <QuoteContext.Provider
      value={{
        basket,
        drawerOpen,
        setDrawerOpen,
        sampleModalOpen,
        setSampleModalOpen,
        addToBasket,
        reorderQuoteItems,
        updateItemQty,
        removeFromBasket,
        clearBasket,
        compareList,
        toggleCompare,
        clearCompare,
        siteConfig,
        setSiteConfig,
        currency,
        setCurrency,
        fxRates,
        formatPrice,
        lang,
        setLang,
        t,
        buyerToken,
        setBuyerToken,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-24 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-leaf/30 bg-forest px-5 py-2.5 text-xs font-bold text-white shadow-elevated"
        >
          <CheckCircle2 className="h-4 w-4 text-harvest" />
          <span>{toast.message}</span>
        </div>
      )}
    </QuoteContext.Provider>
  );
}

export function useQuote() {
  const ctx = useContext(QuoteContext);
  if (!ctx) throw new Error('useQuote must be used within QuoteProvider');
  return ctx;
}
