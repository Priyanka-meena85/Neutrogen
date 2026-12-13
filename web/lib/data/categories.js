/* Product category catalogue — single source of truth for the API, sitemap, SSR meta and the web app.
   `name` must equal the `category` value stored on products. */
export const CATEGORIES = [
  {
    slug: 'organic-botanicals',
    name: 'Organic Botanicals',
    icon: 'Leaf',
    tagline: 'Adaptogens & roots, standardized for formulators',
    description:
      'Ashwagandha, Safed Musli, Tulsi, Amla and other classical Indian botanicals — shade-dried, steam-sterilized and milled to your mesh size for nutraceutical, ayurvedic and functional-food brands.',
    benefits: ['Adaptogenic root & leaf powders', 'HPLC-verified marker compounds', 'Custom mesh sizes 40–200', 'Bulk 25 kg to full-container loads'],
    faqs: [
      { q: 'Can you standardize botanicals to a specific marker compound?', a: 'Yes. We can supply lots verified by HPLC against agreed specifications such as Withanolides or Saponins. Share your target range with the export desk.' },
      { q: 'What is the minimum order for botanical powders?', a: 'Bulk MOQ starts at 25 kg to 50 kg per SKU. R&D sample kits are available before you commit to a larger lot.' },
    ],
    metaTitle: 'Organic Botanical Powders Exporter India | Ashwagandha, Safed Musli, Tulsi',
    metaDescription:
      'Bulk organic botanical powders from India — Ashwagandha, Safed Musli, Tulsi, Amla. Steam-sterilized, batch-tested, export documents included.',
  },
  {
    slug: 'superfoods',
    name: 'Superfoods',
    icon: 'Sparkles',
    tagline: 'Nutrient-dense greens, grasses and functional ingredients',
    description:
      'Moringa, Wheatgrass, Spirulina-style greens and capsules for supplement brands, smoothie makers and clean-label food manufacturers, available in bulk powder or private-label capsules.',
    benefits: ['Shade-dried to protect chlorophyll', 'Vegan HPMC capsule OEM', 'Low moisture, 24-month shelf life', 'Private-label packing available'],
    faqs: [
      { q: 'Do you offer private-label capsules?', a: 'Yes. We fill 500 mg vegan HPMC capsules and can pack in your branded bottles or pouches.' },
      { q: 'How do you preserve colour and nutrients?', a: 'Leaves are shade-dried below 42°C and steam-sterilized without Ethylene Oxide to retain chlorophyll and heat-sensitive nutrients.' },
    ],
    metaTitle: 'Organic Superfood Powders & Capsules Exporter | Moringa, Wheatgrass',
    metaDescription:
      'Organic Moringa, Wheatgrass and superfood powders and vegan capsules in bulk or private label. Shade-dried, EtO-free, with batch COA.',
  },
  {
    slug: 'vegetable-powders',
    name: 'Vegetables',
    icon: 'Carrot',
    tagline: 'Dehydrated vegetable powders for food & beverage',
    description:
      'Tomato, Green Chilli, Okra, Carrot, Capsicum, Bottle Gourd, Bitter Gourd, Raw Banana, Cucumber, Beetroot and Spinach powders with strong natural colour and flavour — ideal for functional beverages, seasonings, bakery and baby-food applications.',
    benefits: ['Natural colour & nutrition', 'Free-flowing fine powders', 'Low microbial load', 'Consistent batch colour'],
    faqs: [
      { q: 'Are vegetable powders suitable as natural colourants?', a: 'Beetroot and Spinach powders are widely used for natural colour. We supply colour-consistent lots with a batch COA.' },
    ],
    metaTitle: 'Vegetable Powders Supplier India | Tomato, Okra, Carrot, Beetroot',
    metaDescription:
      'Dehydrated vegetable powders — Tomato, Green Chilli, Okra, Carrot, Capsicum, Bottle Gourd, Bitter Gourd, Raw Banana, Cucumber, Spinach, Beetroot. Bulk export from India.',
  },
  {
    slug: 'fruit-powders',
    name: 'Fruits',
    icon: 'Apple',
    tagline: 'Fruit powders & flakes rich in natural vitamins',
    description:
      'Amla, Mango and other fruit powders prepared by gentle low-temperature drying, supplied for nutrition bars, beverages, gummies and Ayurvedic formulations.',
    benefits: ['Vitamin-rich dried fruit powders', 'Gentle low-temperature drying', 'Ideal for gummies & beverages', 'Clean-label, no carriers'],
    faqs: [
      { q: 'Do your fruit powders contain carriers or sugar?', a: 'Our fruit powders are single-ingredient with no added sugar or carrier unless you request a specific spray-dried format.' },
    ],
    metaTitle: 'Organic Fruit Powders Exporter India | Amla, Mango',
    metaDescription: 'Single-ingredient organic fruit powders from India for nutraceuticals, beverages and gummies. Batch-tested and export-ready.',
  },
  {
    slug: 'herbal-extracts',
    name: 'Herbal Extracts',
    icon: 'FlaskConical',
    tagline: 'Standardized extracts for supplements & nutraceuticals',
    description:
      'Concentrated, standardized herbal extracts — Ashwagandha, Curcumin, Bacopa and more — specified by marker compound for capsules, tablets and functional formulations.',
    benefits: ['Standardized marker compounds', 'Water-ethanol extraction', 'Suited to capsules & tablets', 'COA with HPLC assay'],
    faqs: [
      { q: 'Which extraction solvents do you use?', a: 'Our extracts use food-grade water and ethanol. Full solvent and residual-solvent data is supplied on the COA.' },
      { q: 'Can you match a custom specification?', a: 'Yes, within technical feasibility. Send your target assay and we will confirm lead time and MOQ.' },
    ],
    metaTitle: 'Standardized Herbal Extracts Manufacturer India | Ashwagandha, Curcumin',
    metaDescription:
      'Standardized herbal extracts for supplements — Ashwagandha, Curcumin 95%, Bacopa. HPLC-assayed, bulk supply with COA.',
  },
  {
    slug: 'spices-seasonings',
    name: 'Spices & Seasonings',
    icon: 'Flame',
    tagline: 'Whole and ground spices with export-grade hygiene',
    description:
      'Black pepper, Ginger, Cardamom and other spices — cleaned, steam-sterilized and ground to order for food manufacturers, seasoning blenders and retail packers.',
    benefits: ['Steam-sterilized, low microbial load', 'Whole, cracked or ground', 'Aflatoxin & pesticide tested', 'Retail or bulk packing'],
    faqs: [
      { q: 'Are spices steam-sterilized?', a: 'Yes. We use validated steam sterilization without Ethylene Oxide to meet strict importing-country microbial limits.' },
    ],
    metaTitle: 'Organic Spices Exporter India | Black Pepper, Ginger, Cardamom',
    metaDescription: 'Steam-sterilized organic spices — black pepper, ginger, cardamom — whole or ground, tested and packed for export.',
  },
  {
    slug: 'herbal-teas',
    name: 'Herbal Teas & Infusions',
    icon: 'Coffee',
    tagline: 'Tea-cut herbs and blends for infusions',
    description:
      'Tulsi, Moringa and Hibiscus tea cuts and ready-to-blend infusions for tea brands, cafés and wellness retailers, supplied loose or filled in tea bags.',
    benefits: ['Tea-cut sizes for bags & loose', 'Natural aroma retention', 'Custom blends', 'Retail pouch & sachet OEM'],
    faqs: [
      { q: 'Can you create a custom herbal tea blend?', a: 'Yes. Our blend desk can formulate to your flavour brief and pack into bags, sachets or pouches under your brand.' },
    ],
    metaTitle: 'Herbal Tea Ingredients Supplier India | Tulsi, Moringa, Hibiscus',
    metaDescription: 'Organic herbal tea cuts and custom infusion blends — Tulsi, Moringa, Hibiscus — for private-label tea brands.',
  },
  {
    slug: 'seeds-grains',
    name: 'Seeds & Grains',
    icon: 'Wheat',
    tagline: 'Cleaned seeds for food, oils and nutrition',
    description:
      'Flaxseed, Sesame and Basil (Sabja) seeds — machine-cleaned and sorted for bakery, snack, nutrition-bar and cold-press oil customers.',
    benefits: ['Machine-cleaned & sorted', 'Whole or milled', 'Low foreign matter', 'Bulk bags or retail packs'],
    faqs: [
      { q: 'What purity do you supply?', a: 'Seeds are cleaned and sorted to agreed purity levels. Specifications are confirmed on the COA for each lot.' },
    ],
    metaTitle: 'Organic Seeds Exporter India | Flaxseed, Sesame, Basil Seeds',
    metaDescription: 'Cleaned organic seeds — flaxseed, sesame, basil seeds — whole or milled, bulk export from India with COA.',
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));
export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);
