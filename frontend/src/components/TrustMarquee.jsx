import { FlaskConical, Globe2, Leaf, PackageCheck, Pill, Soup } from 'lucide-react';

const SECTORS = [
  { label: 'Nutraceutical & Supplement Brands', icon: Pill },
  { label: 'Functional Beverages & Greens', icon: Leaf },
  { label: 'Ayurvedic & Herbal Formulators', icon: FlaskConical },
  { label: 'Clean-Label Food Processors', icon: Soup },
  { label: 'USA • EU • GCC Global Export', icon: Globe2 },
  { label: 'Private Label & OEM Packing', icon: PackageCheck },
];

export default function TrustMarquee() {
  const repeated = [...SECTORS, ...SECTORS, ...SECTORS];

  return (
    <div className="overflow-hidden border-y border-forest/10 bg-white py-4">
      <div className="animate-marquee flex items-center gap-10">
        {repeated.map((item, index) => (
          <div
            key={`${item.label}-${index}`}
            className="flex items-center gap-2.5 whitespace-nowrap text-sm font-bold tracking-wide text-forest"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-light text-leaf">
              <item.icon className="h-4 w-4" />
            </span>
            <span>{item.label}</span>
            <span className="ml-6 text-harvest">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}
