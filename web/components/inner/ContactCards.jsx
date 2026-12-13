'use client';

import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

export default function ContactCards({ siteConfig }) {
  const wa = `https://wa.me/${String(siteConfig.whatsappNumber || '').replace(/\D/g, '')}`;
  const cards = [
    { icon: Mail, title: 'Export Desk Email', value: siteConfig.contactEmail, href: `mailto:${siteConfig.contactEmail}`, badge: 'Reply < 4 hrs' },
    { icon: Phone, title: 'Call / WhatsApp', value: siteConfig.contactPhone, href: `tel:${String(siteConfig.contactPhone || '').replace(/\s/g, '')}`, badge: 'Mon-Sat, IST' },
    { icon: MessageCircle, title: 'WhatsApp Chat', value: 'Message the trade desk', href: wa, badge: 'Fast replies' },
    { icon: MapPin, title: 'Manufacturing Unit', value: siteConfig.manufacturingAddress, badge: 'Rajasthan, India' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8" aria-label="Contact options">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ icon: Icon, title, value, href, badge }) => {
          const Wrapper = href ? 'a' : 'div';
          const linkProps = href
            ? { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
            : {};
          return (
            <li key={title}>
              <Wrapper
                {...linkProps}
                className="flex h-full flex-col gap-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-elevated"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-light text-leaf">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">{title}</div>
                  <div className="mt-1 break-words font-heading text-sm font-extrabold text-forest">{value}</div>
                </div>
                <span className="mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-harvest-light px-2.5 py-0.5 text-[11px] font-bold text-harvest-dark">
                  <Clock className="h-3 w-3" />
                  {badge}
                </span>
              </Wrapper>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
