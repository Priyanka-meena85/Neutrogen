import { Link } from 'react-router-dom';
import { useQuote } from '../context/QuoteContext';
import { resetConsent } from '../lib/consent';

export default function Footer({ latestBlogs = [] }) {
  const { siteConfig } = useQuote();
  // Show registration IDs only when they are real (never the seeded placeholder values).
  const ids = [
    ['GSTIN', siteConfig.gstPlaceholder],
    ['CIN', siteConfig.cinPlaceholder],
  ].filter(([, v]) => v && !/placeholder|0000/i.test(String(v)));

  return (
    <footer className="bg-forest pb-16 text-cream sm:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-heading text-xl font-extrabold text-forest">
                N
              </span>
              <div>
                <div className="font-heading text-base font-extrabold text-white">
                  NUTRAGEN AGRO TECH
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-widest text-harvest">
                  Private Limited
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-cream/80">
              Preserving Nature. Delivering Quality. Indian manufacturer and exporter of organic Moringa,
              Ashwagandha, Turmeric, Superfoods &amp; Dehydrated Botanicals.
            </p>
            {ids.length > 0 && (
              <div className="mt-4 space-y-1 text-[11px] text-cream/70">
                {ids.map(([label, value]) => (
                  <div key={label}>
                    <strong>{label}:</strong> {value}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-harvest">
              Platform Pages
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-medium text-cream/85">
              <li>
                <Link to="/products" className="hover:text-white">
                  Organic Botanicals Catalogue
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white">
                  All Product Categories
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white">
                  About NutraGen
                </Link>
              </li>
              <li>
                <Link to="/process" className="hover:text-white">
                  8-Stage Steam &amp; Drying Process
                </Link>
              </li>
              <li>
                <Link to="/bulk-quote" className="hover:text-white">
                  Export Quote &amp; Custom OEM Builder
                </Link>
              </li>
              <li>
                <Link to="/quality" className="hover:text-white">
                  Compliance Vault &amp; Batch Traceability
                </Link>
              </li>
              <li>
                <Link to="/buyer" className="hover:text-white">
                  International Buyer Portal
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-white">
                  NutraGen Journal (Blog)
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact &amp; R&amp;D Sample Kits
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white">
                  Admin &amp; SEO CMS
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-harvest">
              Latest Insights
            </h3>
            {latestBlogs.length > 0 ? (
              <ul className="mt-4 space-y-3 text-xs text-cream/85">
                {latestBlogs.slice(0, 3).map((b) => (
                  <li key={b._id || b.slug}>
                    <Link
                      to={`/blog/${b.slug}`}
                      className="line-clamp-2 font-medium leading-snug hover:text-harvest"
                    >
                      {b.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs text-cream/70">
                Latest articles couldn't load right now. <Link to="/blog" className="font-bold text-harvest hover:underline">Visit the journal →</Link>
              </p>
            )}
          </div>

          <div>
            <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-harvest">
              Corporate &amp; Plant
            </h3>
            <div className="mt-4 space-y-2.5 text-xs text-cream/85">
              <p>
                <strong>Phone / WhatsApp:</strong> {siteConfig.contactPhone}
              </p>
              <p>
                <strong>Email:</strong> {siteConfig.contactEmail}
              </p>
              <p>
                <strong>Manufacturing Unit:</strong> {siteConfig.manufacturingAddress}
              </p>
              <p>
                <strong>Corporate Office:</strong>{' '}
                {siteConfig.corporateAddress || siteConfig.officeAddress}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-cream/70 sm:flex-row">
          <p>© 2026 NutraGen Agro Tech Private Limited. All Rights Reserved.</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <button type="button" onClick={resetConsent} className="hover:text-white">Cookie preferences</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
