import { CATEGORY_NAMES } from '../data/categories.js';
import { z } from 'zod';
import { cleanPlainText, isValidSafeUrl } from '../utils/sanitize.js';

const nonEmptyText = (min, max, label) =>
  z
    .string({ required_error: `${label} is required` })
    .transform((v) => cleanPlainText(v))
    .refine((v) => v.length >= min, `${label} must be at least ${min} characters`)
    .refine((v) => v.length <= max, `${label} must be under ${max} characters`);

export const enquirySchema = z.object({
  name: nonEmptyText(2, 100, 'Name'),
  companyName: nonEmptyText(2, 140, 'Company Name'),
  phone: nonEmptyText(7, 25, 'Phone').refine(
    (v) => /^[+\d\s()-]{7,25}$/.test(v),
    'Please provide a valid phone number'
  ),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address')
    .max(150),
  productInterest: nonEmptyText(2, 150, 'Product Interest'),
  quantity: nonEmptyText(1, 80, 'Quantity'),
  message: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 1500)),
});

export const quoteSchema = z.object({
  companyName: nonEmptyText(2, 140, 'Company Name'),
  contactName: nonEmptyText(2, 100, 'Contact Name'),
  email: z.string().trim().toLowerCase().email('Valid email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone').refine(
    (v) => /^[+\d\s()-]{7,25}$/.test(v),
    'Please provide a valid phone number'
  ),
  destination: z.enum(['India', 'Export']),
  incoterm: z
    .string()
    .optional()
    .default('FOB Nhava Sheva')
    .transform((v) => cleanPlainText(v).slice(0, 60)),
  packaging: z.enum(['200g', '500g', '1kg', '5kg', '25kg Bulk']),
  currency: z.enum(['INR', 'USD', 'EUR', 'AED', 'GBP']).optional().default('USD'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantityKg: z.number().min(10, 'Minimum 10 kg per item').max(100000),
        grade: z
          .string()
          .optional()
          .default('Raw Organic Powder')
          .transform((v) => cleanPlainText(v).slice(0, 80)),
      })
    )
    .min(1, 'At least one product item is required'),
  notes: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 1000)),
});

export const sampleKitSchema = z.object({
  companyName: nonEmptyText(2, 140, 'Company Name'),
  contactName: nonEmptyText(2, 100, 'Contact Name'),
  email: z.string().trim().toLowerCase().email('Valid email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone').refine(
    (v) => /^[+\d\s()-]{7,25}$/.test(v),
    'Please provide a valid phone number'
  ),
  country: nonEmptyText(2, 80, 'Destination Country'),
  shippingAddress: nonEmptyText(8, 300, 'Shipping Address'),
  selectedProducts: z
    .array(z.string().transform(cleanPlainText))
    .min(1, 'Select at least 1 botanical sample')
    .max(5, 'Maximum 5 botanical samples per kit'),
  courierMethod: z
    .string()
    .optional()
    .default('DHL Express Air (3-5 Days)')
    .transform((v) => cleanPlainText(v).slice(0, 80)),
  notes: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 600)),
});

export const orderSchema = z.object({
  buyerName: nonEmptyText(2, 100, 'Full Name'),
  email: z.string().trim().toLowerCase().email('Valid email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone').refine(
    (v) => /^[+\d\s()-]{7,25}$/.test(v),
    'Please provide a valid phone number'
  ),
  address: nonEmptyText(8, 300, 'Address'),
  city: nonEmptyText(2, 80, 'City'),
  state: nonEmptyText(2, 80, 'State'),
  pincode: nonEmptyText(4, 12, 'PIN / ZIP Code').refine(
    (v) => /^[A-Za-z0-9\s-]{4,12}$/.test(v),
    'Please provide a valid PIN/ZIP code'
  ),
  country: z
    .string()
    .optional()
    .default('India')
    .transform((v) => cleanPlainText(v || 'India').slice(0, 80)),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        packLabel: z.string().min(1).max(20),
        qty: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Your cart is empty'),
  notes: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 500)),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email required'),
  password: z.string().min(6, 'Password is required').max(128),
});

export const buyerRegisterSchema = z.object({
  name: nonEmptyText(2, 100, 'Full Name'),
  companyName: nonEmptyText(2, 140, 'Company Name'),
  email: z.string().trim().toLowerCase().email('Valid business email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone'),
  country: nonEmptyText(2, 80, 'Country'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .refine(
      (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v),
      'Password must contain uppercase, lowercase, and a number'
    ),
});

export const plantTourSchema = z.object({
  companyName: nonEmptyText(2, 140, 'Company Name'),
  contactName: nonEmptyText(2, 100, 'Contact Name'),
  email: z.string().trim().toLowerCase().email('Valid email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone / WhatsApp'),
  facility: nonEmptyText(3, 120, 'Facility').optional().default('Raipuria Pali Manufacturing Unit (Video Tour)'),
  preferredDate: nonEmptyText(4, 40, 'Preferred Date'),
  preferredSlot: nonEmptyText(3, 60, 'Time Slot'),
  notes: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 800)),
});

export const customBlendSchema = z.object({
  companyName: nonEmptyText(2, 140, 'Company Name'),
  contactName: nonEmptyText(2, 100, 'Contact Name'),
  email: z.string().trim().toLowerCase().email('Valid email required').max(150),
  phone: nonEmptyText(7, 25, 'Phone'),
  components: z
    .array(
      z.object({
        productName: nonEmptyText(2, 120, 'Botanical'),
        percentage: z.coerce.number().min(5).max(100),
      })
    )
    .min(2, 'Select at least 2 botanicals for a custom blend')
    .max(5, 'Maximum 5 botanicals per custom blend')
    .refine(
      (arr) => Math.round(arr.reduce((s, x) => s + x.percentage, 0)) === 100,
      'Blend component percentages must add up to exactly 100%'
    ),
  format: z.enum(['Fine Powder Blend (100 Mesh)', 'Vegan Capsules (HPMC)', 'Tea-Bag Cut (TBC)', 'Gummy / Beverage Premix']),
  packaging: z.enum(['25kg Bulk Drum', '500g OEM Pouch', '250g Retail Jar', '1kg Foil Bag']),
  quantityKg: z.coerce.number().min(50, 'Minimum custom OEM batch is 50 kg').max(50000),
  notes: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 1000)),
});

export const createTeamUserSchema = z.object({
  name: nonEmptyText(2, 100, 'Name'),
  email: z.string().trim().toLowerCase().email('Valid email required'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .refine(
      (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v),
      'Password must contain uppercase, lowercase, and a number'
    ),
  role: z.enum(['super_admin', 'export_sales', 'seo_editor']),
});

export const productSchema = z.object({
  name: nonEmptyText(2, 120, 'Product Name'),
  botanicalName: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  slug: z
    .string()
    .optional()
    .transform((v) => cleanPlainText(v || '').toLowerCase()),
  category: z.enum(CATEGORY_NAMES),
  form: z.enum(['Flakes', 'Powder', 'Capsules', 'Extract', 'Whole / Cut']),
  hsCode: z
    .string()
    .optional()
    .default('1211.90')
    .transform((v) => cleanPlainText(v).slice(0, 30)),
  activeCompounds: z
    .string()
    .optional()
    .default('100% Pure Organic')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  certifications: z
    .array(z.string().transform(cleanPlainText))
    .optional()
    .default(['USDA Organic', 'EU Organic', 'NPOP']),
  applications: z.array(z.string().transform(cleanPlainText)).optional().default(['Capsules & Tablets']),
  gradeOptions: z
    .array(
      z.object({
        name: z.string().transform(cleanPlainText),
        multiplier: z.coerce.number().min(0.5).max(10),
        potencyNote: z.string().transform(cleanPlainText),
      })
    )
    .optional()
    .default([]),
  shortDescription: nonEmptyText(10, 300, 'Short Description'),
  description: nonEmptyText(20, 3000, 'Description'),
  image: z
    .string()
    .trim()
    .refine(isValidSafeUrl, 'Image must be a valid http(s) URL or uploaded path'),
  imageAlt: nonEmptyText(3, 180, 'Image Alt Text'),
  shelfLife: nonEmptyText(2, 60, 'Shelf Life'),
  moqKg: z.coerce.number().min(1).max(50000),
  pricePerKg: z.coerce.number().min(10).max(50000),
  moisturePercent: nonEmptyText(1, 30, 'Moisture %'),
  meshOrSize: nonEmptyText(1, 60, 'Mesh / Size'),
  rehydrationRatio: nonEmptyText(2, 60, 'Rehydration Ratio'),
  freshEquivalentFactor: z.coerce.number().min(1).max(30).default(8),
  waterPer100gMl: z.coerce.number().min(50).max(2000).default(450),
  servingsPer100g: z.coerce.number().min(1).max(100).default(25),
  origin: z
    .string()
    .optional()
    .default('NPOP Certified Organic Farms, India')
    .transform((v) => cleanPlainText(v)),
  uses: z.array(z.string().transform(cleanPlainText)).min(1, 'At least one use is required'),
  packagingOptions: z
    .array(z.string().transform(cleanPlainText))
    .min(1, 'At least one packaging option is required'),
  inStock: z.boolean().default(true),
  featured: z.boolean().default(false),
  needsReview: z.boolean().default(false),
  metaTitle: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  metaDescription: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 220)),
});

export const blogSchema = z.object({
  title: nonEmptyText(5, 180, 'Title'),
  slug: z
    .string()
    .optional()
    .transform((v) => cleanPlainText(v || '').toLowerCase()),
  // Free-text topic — validated against the live BlogCategory list in the route handler
  // (not a zod enum) so admins can add categories without a code change.
  category: nonEmptyText(2, 60, 'Category'),
  type: z.enum(['Blog', 'Article']).default('Blog'),
  coverImage: z
    .string()
    .trim()
    .refine(isValidSafeUrl, 'Cover Image must be a valid URL or uploaded path'),
  coverImageAlt: nonEmptyText(3, 180, 'Cover Image Alt Text'),
  excerpt: nonEmptyText(20, 400, 'Excerpt'),
  content: z.string().min(50, 'Blog content must be at least 50 characters').max(50000),
  tags: z.array(z.string().transform(cleanPlainText)).default([]),
  author: nonEmptyText(2, 100, 'Author'),
  readingTime: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v)),
  status: z.enum(['Published', 'Draft']).default('Draft'),
  publishDate: z.string().optional().nullable(),
  scheduleDate: z.string().optional().nullable(),
  metaTitle: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  metaDescription: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 240)),
  focusKeyword: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 100)),
  canonicalUrl: z
    .string()
    .optional()
    .default('')
    .refine((v) => !v || isValidSafeUrl(v), 'Canonical URL must be a valid URL'),
  ogImage: z
    .string()
    .optional()
    .default('')
    .refine((v) => !v || isValidSafeUrl(v), 'OG Image must be a valid URL or uploaded path'),
});

export const blogCategorySchema = z.object({
  name: nonEmptyText(2, 60, 'Category name'),
});

export const seoSettingsSchema = z.object({
  siteTitle: nonEmptyText(5, 120, 'Site Title'),
  siteDescription: nonEmptyText(10, 260, 'Site Description'),
  defaultOgImage: z
    .string()
    .optional()
    .default('')
    .refine((v) => !v || isValidSafeUrl(v), 'Default OG Image must be a valid URL'),
  googleAnalyticsId: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 50)),
  gscVerificationCode: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  bingVerificationCode: z
    .string()
    .optional()
    .default('')
    .transform((v) => cleanPlainText(v).slice(0, 120)),
  robotsTxt: z.string().min(10).max(4000),
});

export const contactSettingsSchema = z.object({
  contactPhone: nonEmptyText(5, 80, 'Contact Phone'),
  contactEmail: nonEmptyText(5, 120, 'Contact Email'),
  whatsappNumber: nonEmptyText(7, 25, 'WhatsApp Number'),
  manufacturingAddress: nonEmptyText(10, 260, 'Manufacturing Address').optional(),
  corporateAddress: nonEmptyText(10, 260, 'Corporate Address').optional(),
  officeAddress: nonEmptyText(10, 260, 'Office Address'),
  gstPlaceholder: nonEmptyText(5, 80, 'GST Number'),
  cinPlaceholder: nonEmptyText(5, 80, 'CIN Number'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password is required'),
  newPassword: z
    .string()
    .min(10, 'New password must be at least 10 characters')
    .max(128)
    .refine(
      (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v),
      'New password must contain uppercase, lowercase, and a number'
    ),
});
