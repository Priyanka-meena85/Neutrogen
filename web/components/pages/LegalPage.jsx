'use client';

import { useEffect } from 'react';
import { Link, useLocation } from '@/components/router-compat';
import { useQuote } from '@/context/QuoteContext';
import { resetConsent } from '@/lib/client/consent';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import Footer from '@/components/Footer';

const UPDATED = '3 December 2026';

function buildDocs(siteConfig) {
  const company = 'NutraGen Agro Tech Private Limited';
  const email = siteConfig.contactEmail || 'exports@nutragenagrotech.com';
  return {
    '/privacy': {
      title: 'Privacy Policy',
      subtitle: 'How we collect, use and protect the information you share with us.',
      sections: [
        ['Who we are', `${company} ("we", "us") manufactures and exports organic botanical ingredients. This policy explains how we handle personal data collected through this website. Contact: ${email}.`],
        ['Information we collect', 'Details you submit in enquiry, quote, sample-kit and contact forms (name, company, email, phone, country, product interest and message); buyer-portal account details; and basic technical data (IP address, browser type, pages viewed) collected through essential logs and, only with your consent, analytics cookies.'],
        ['How we use it', 'To respond to enquiries and quotes, ship samples, prepare export documentation, operate the buyer portal, keep the site secure and prevent abuse, and — where you have asked for it — send product or market updates. We do not sell personal data.'],
        ['Legal bases', 'Performance of a contract or steps you request before one (quotes and orders), our legitimate interests in running and securing a B2B export business, legal obligations (customs and tax records), and your consent (analytics cookies, marketing email).'],
        ['Sharing', 'We share data only with service providers that help us run the business (hosting, email delivery, couriers such as DHL, payment and customs agents) under appropriate confidentiality terms, and with authorities where legally required.'],
        ['International transfers', 'We operate from India and serve buyers worldwide, so your data may be processed in India and other countries where our providers operate, with safeguards appropriate to the transfer.'],
        ['Retention', 'Enquiry and order records are kept as long as needed for the relationship and for legal, tax and customs retention periods; analytics data is kept in anonymised form.'],
        ['Your rights', `Depending on where you live you may have the right to access, correct, delete or restrict use of your data, to object to processing, to withdraw consent, and to complain to your data-protection authority. Write to ${email} and we will respond within a reasonable time.`],
        ['Cookies', 'We use essential cookies (sign-in sessions, security tokens, your preferences) and, only if you accept, anonymous analytics cookies. You can change your choice at any time using the "Cookie preferences" link in the footer.'],
        ['Security', 'We use encrypted connections, hashed credentials, access controls and audit logging. No system is perfectly secure, so please share only the information needed for your enquiry.'],
        ['Changes', `We may update this policy; the date above shows the latest revision.`],
      ],
    },
    '/terms': {
      title: 'Terms of Use & Sale',
      subtitle: 'The terms that apply to using this website and to quotations we issue.',
      sections: [
        ['About these terms', `By using this website you agree to these terms. The website is operated by ${company}. It is intended for business buyers (B2B).`],
        ['Website content', 'Product information, specifications and indicative prices are provided for guidance and may change without notice. They are not a binding offer until confirmed in a written quotation or proforma invoice from us.'],
        ['Quotations and orders', 'Quotations state their validity, price basis (for example FOB or CIF), MOQ, payment terms and lead time. A contract is formed only when both parties confirm the order in writing. Prices exclude duties, taxes and charges in the destination country unless stated.'],
        ['Samples', 'Sample kits are provided for evaluation. Sample fees, shipping and any refund or credit against a first order are as stated at the time of request.'],
        ['Quality and documents', 'Goods are supplied to the agreed specification with a batch certificate of analysis. Claims about quality or quantity must be notified in writing within the period stated in the order terms, with batch details and supporting evidence.'],
        ['Intellectual property', 'Site content, text, images and the NutraGen Agro / NutraGen names and logos belong to us or our licensors and may not be reused without permission. Private-label artwork you supply remains yours.'],
        ['Acceptable use', 'Do not attempt to disrupt or gain unauthorised access to the website, scrape it at scale, or submit false or unlawful information.'],
        ['Liability', 'To the extent permitted by law, we are not liable for indirect or consequential loss arising from use of the website. Nothing limits liability that cannot be limited by law.'],
        ['Governing law', 'Unless a signed contract says otherwise, these terms are governed by the laws of India, and the courts at our registered office have jurisdiction.'],
        ['Contact', `Questions about these terms: ${email}.`],
      ],
    },
    '/shipping-returns': {
      title: 'Shipping, Cancellation & Returns',
      subtitle: 'Applies to direct retail orders placed through our online checkout (not B2B export quotations, which follow the shipment terms in the quotation itself).',
      sections: [
        ['Shipping & delivery', 'Orders are packed and dispatched within 3–5 business days of payment confirmation. Delivery timelines after dispatch depend on your location and courier serviceability, typically 3–8 business days within India. Shipping is free on orders of ₹999 or more; a flat ₹79 charge applies below that.'],
        ['Order tracking', 'Once dispatched, tracking details are sent to the email used at checkout. You can also check order status anytime from the confirmation link emailed to you.'],
        ['Cancellation', 'You may cancel an order free of charge any time before it is dispatched, by emailing us with your order ID. Once an order has been dispatched it cannot be cancelled, but it may still be eligible for return under the policy below. (Owner note: confirm this cancellation window matches your actual fulfilment process before launch.)'],
        ['Returns & refunds', 'Because our products are consumable botanical powders, capsules and extracts, we cannot accept returns of opened or used packs for hygiene and food-safety reasons. We will replace or refund an order, in full, if: it arrives damaged, you received the wrong product, or the pack is defective or tampered with on arrival. Report this within 48 hours of delivery, with your order ID and a photo of the item and packaging, to the email below. (Owner note: confirm this reporting window and whether unopened, unused packs should also be returnable, before launch.)'],
        ['Refund method & timeline', 'Approved refunds are issued to the original payment method within 7–10 business days of approval. Where a replacement is agreed instead, it is dispatched at no extra cost.'],
        ['Non-returnable items', 'Custom/OEM private-label orders and R&D sample kits are not eligible for return or refund once dispatched, as they are prepared to order.'],
        ['Contact', `For cancellations, damaged/wrong-item reports or refund status, write to ${email} with your order ID.`],
      ],
    },
  };
}

export default function LegalPage() {
  const { pathname } = useLocation();
  const { siteConfig } = useQuote();
  const docs = buildDocs(siteConfig);
  const doc = docs[pathname] || docs['/privacy'];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <main>
      <SeoHead title={`${doc.title} | NutraGen Agro Tech`} description={doc.subtitle} ogImage={siteConfig.defaultOgImage} />
      <PageHero eyebrow="Legal" title={doc.title} subtitle={doc.subtitle} />
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wider text-harvest-dark">Last updated {UPDATED}</p>
        <div className="mt-6 space-y-8">
          {doc.sections.map(([h, body], i) => (
            <section key={h}>
              <h2 className="font-heading text-lg font-extrabold text-forest">{i + 1}. {h}</h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{body}</p>
            </section>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-4 border-t border-forest/10 pt-6 text-xs font-bold">
          <Link to="/privacy" className="text-forest hover:text-harvest-dark">Privacy Policy</Link>
          <Link to="/terms" className="text-forest hover:text-harvest-dark">Terms</Link>
          <Link to="/shipping-returns" className="text-forest hover:text-harvest-dark">Shipping &amp; Returns</Link>
          <button type="button" onClick={resetConsent} className="text-forest hover:text-harvest-dark">Cookie preferences</button>
        </div>
      </article>
      <Footer />
    </main>
  );
}
