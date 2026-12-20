'use client';

import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  FileDown,
  FlaskConical,
  Globe2,
  Leaf,
  MapPin,
  Package,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SmartImage from './SmartImage';

const CERTIFICATIONS = [
  { title: 'USDA & EU Organic', sub: 'NPOP + TRACES TC Ready' },
  { title: 'EtO-Free Sterilized', sub: 'Superheated Steam Only' },
  { title: 'ICP-MS Lab Tested', sub: 'Heavy Metals & MRL Clear' },
  { title: 'FSSAI • HACCP • ISO', sub: 'Global Food Safety Plant' },
  { title: 'Moisture < 5%', sub: '24M Botanical Potency' },
  { title: '100% Pure Whole Plant', sub: 'Zero Fillers or Carriers' },
];

const SAMPLE_CODES = ['NZ-2026-1124', 'NZ-2026-1189', 'NZ-2026-1205', 'NZ-2026-1042'];

export default function FarmAndQuality() {
  const { setSampleModalOpen } = useQuote();
  const [batchCode, setBatchCode] = useState('NZ-2026-1124');
  const [loading, setLoading] = useState(false);
  const [batchResult, setBatchResult] = useState({
    batchCode: 'NZ-2026-1124',
    productName: 'Organic Moringa Leaf Powder (100 Mesh)',
    packingDate: '2026-11-24',
    expiryDate: '2028-11-23',
    moisturePercent: '4.3%',
    microbialCount: 'TPC < 10,000 CFU/g | Heavy Metals & EtO: ND (USP/EU)',
    farmOrigin: 'Dindigul NPOP Organic Cluster #14, Tamil Nadu, India',
    labReportId: 'LAB-NZ-2026-8841',
    qcStatus: 'PASSED',
  });
  const [error, setError] = useState('');

  const [complianceDocs, setComplianceDocs] = useState([]);
  const [activeDocIdx, setActiveDocIdx] = useState(0);

  useEffect(() => {
    apiRequest('/api/compliance-docs')
      .then((res) => setComplianceDocs(res.docs || []))
      .catch(() => {});
  }, []);

  const handleTrace = async (codeOverride) => {
    const code = (codeOverride || batchCode).trim().toUpperCase();
    if (!code) return;
    setBatchCode(code);
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/traceability/${encodeURIComponent(code)}`);
      setBatchResult(res.batch);
    } catch (err) {
      setBatchResult(null);
      setError(err.message || 'Batch code not found');
    } finally {
      setLoading(false);
    }
  };

  const activeDoc = complianceDocs[activeDocIdx];

  return (
    <section id="quality" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      {/* Farm-to-Factory */}
      <div className="grid items-center gap-10 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft lg:grid-cols-12 lg:p-10">
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl">
            <SmartImage
              src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=680&fm=webp&q=72"
              alt="Certified organic farms cultivating Moringa and Ashwagandha for NutraGen Agro Tech"
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="absolute bottom-4 left-4 rounded-2xl bg-forest/95 px-4 py-3 text-white shadow-lg">
              <div className="flex items-center gap-2 text-xs font-bold text-harvest">
                <MapPin className="h-4 w-4" />
                Regenerative Organic Clusters
              </div>
              <p className="mt-1 text-xs text-cream/90">
                Tamil Nadu (Moringa) • Neemuch (Ashwagandha) • Meghalaya (Turmeric)
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            <Leaf className="h-3.5 w-3.5" />
            Soil-to-Supplement Traceability
          </span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
            Certified Organic Origin. Audit-Ready for Global Ports.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-charcoal-muted">
            International supplement and superfood brands require unbroken proof of purity.
            NutraGen Agro Tech partners directly with NPOP &amp; USDA-audited grower cooperatives so
            every batch of Moringa, Ashwagandha, and Turmeric is traceable to its exact harvest
            plot.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CERTIFICATIONS.map((cert) => (
              <div
                key={cert.title}
                className="rounded-2xl border border-forest/10 bg-cream/70 p-3.5 transition hover:border-leaf"
              >
                <div className="flex items-center gap-1.5 font-heading text-xs font-extrabold text-forest">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-leaf" />
                  <span>{cert.title}</span>
                </div>
                <p className="mt-1 text-[11px] text-charcoal-muted">{cert.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Global Export Compliance & Certifications Vault */}
      {complianceDocs.length > 0 && (
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft sm:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
                <Globe2 className="h-3.5 w-3.5" />
                Regulatory &amp; Port Clearance Vault
              </span>
              <h3 className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
                Download Specimen Compliance Packs by Destination
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="inline-flex items-center gap-2 self-start rounded-full bg-forest px-5 py-2.5 text-xs font-extrabold text-white shadow-soft transition hover:bg-forest-dark"
            >
              <Package className="h-4 w-4" />
              Order $99 R&amp;D Sample Kit + COAs
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {complianceDocs.map((doc, idx) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setActiveDocIdx(idx)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  idx === activeDocIdx
                    ? 'bg-forest text-white shadow-soft'
                    : 'border border-forest/15 bg-cream/60 text-forest hover:bg-forest/10'
                }`}
              >
                {doc.region}
              </button>
            ))}
          </div>

          {activeDoc && (
            <div className="mt-6 grid items-center gap-6 rounded-3xl border border-forest/10 bg-cream/60 p-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <span className="text-xs font-extrabold uppercase tracking-wider text-leaf">
                  {activeDoc.standard}
                </span>
                <h4 className="mt-1 font-heading text-xl font-extrabold text-forest">
                  {activeDoc.title}
                </h4>
                <p className="mt-2 text-sm text-charcoal-muted">{activeDoc.summary}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {activeDoc.checklist.map((item) => (
                    <div key={item} className="flex items-start gap-2 text-xs font-semibold text-forest">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
                <a
                  href={getApiUrl(`/api/compliance/${activeDoc.id}/sample.pdf`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-harvest px-6 py-3.5 font-heading text-xs font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white lg:w-auto"
                >
                  <FileDown className="h-4 w-4" />
                  Download Compliance PDF
                </a>
                <span className="text-[11px] text-charcoal-muted">
                  Includes specimen lab limits &amp; export workflow
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Batch Traceability Checker */}
      <div className="rounded-3xl border border-forest/15 bg-gradient-to-br from-forest to-forest-dark p-6 text-white shadow-elevated sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-harvest">
              <FileCheck2 className="h-3.5 w-3.5" />
              Live Batch COA &amp; Traceability Checker
            </span>
            <h3 className="mt-3 font-heading text-2xl font-extrabold text-white sm:text-3xl">
              Verify Any Organic Lot Instantly
            </h3>
            <p className="mt-2 text-sm text-cream/80">
              Enter a batch code (e.g.{' '}
              <code className="rounded bg-white/15 px-1.5 py-0.5 text-harvest">NZ-2026-1124</code>{' '}
              for Moringa or{' '}
              <code className="rounded bg-white/15 px-1.5 py-0.5 text-harvest">NZ-2026-1189</code>{' '}
              for Ashwagandha) to inspect farm origin, moisture %, and lab QC status.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTrace();
              }}
              className="mt-5 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
                <input
                  type="text"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="Enter Batch Code e.g. NZ-2026-1124"
                  aria-label="Batch code"
                  className="w-full rounded-2xl bg-white py-3 pl-10 pr-4 text-sm font-semibold text-charcoal outline-none ring-2 ring-transparent focus:ring-harvest"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-2xl bg-harvest px-5 py-3 font-heading text-sm font-bold text-forest-dark transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
              >
                {loading ? 'Checking...' : 'Verify'}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-cream/75">
              <span>Sample lots:</span>
              {SAMPLE_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleTrace(code)}
                  className="rounded-full border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-cream hover:bg-white/15"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            {error && (
              <div className="rounded-2xl border border-harvest/40 bg-harvest/15 p-5 text-sm text-cream">
                {error}
              </div>
            )}

            {batchResult && (
              <div className="rounded-3xl bg-cream p-6 text-charcoal shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                      Batch ID: {batchResult.batchCode}
                    </div>
                    <h4 className="mt-0.5 font-heading text-xl font-extrabold text-forest">
                      {batchResult.productName}
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-1.5 text-xs font-extrabold text-white">
                    <CheckCircle2 className="h-4 w-4" />
                    QC STATUS: {batchResult.qcStatus}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                  <div className="rounded-2xl bg-white p-3">
                    <div className="text-[11px] font-semibold text-charcoal-muted">Packing Date</div>
                    <div className="mt-1 font-heading text-sm font-bold text-forest">
                      {batchResult.packingDate}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white p-3">
                    <div className="text-[11px] font-semibold text-charcoal-muted">Best Before</div>
                    <div className="mt-1 font-heading text-sm font-bold text-forest">
                      {batchResult.expiryDate}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white p-3">
                    <div className="text-[11px] font-semibold text-charcoal-muted">Moisture %</div>
                    <div className="mt-1 font-heading text-sm font-bold text-leaf">
                      {batchResult.moisturePercent}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white p-3">
                    <div className="text-[11px] font-semibold text-charcoal-muted">Lab Report</div>
                    <div className="mt-1 font-heading text-sm font-bold text-forest">
                      {batchResult.labReportId}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs font-medium text-charcoal">
                    <Award className="h-4 w-4 shrink-0 text-harvest" />
                    <span>
                      <strong>Origin:</strong> {batchResult.farmOrigin}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs font-medium text-charcoal">
                    <FlaskConical className="h-4 w-4 shrink-0 text-leaf" />
                    <span>
                      <strong>Lab Assay:</strong> {batchResult.microbialCount}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
