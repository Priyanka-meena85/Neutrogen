import mongoose from 'mongoose';
import { CATEGORY_NAMES } from '../data/categories.js';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    botanicalName: { type: String, default: '', trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: CATEGORY_NAMES,
      required: true,
    },
    form: { type: String, enum: ['Flakes', 'Powder', 'Capsules', 'Extract', 'Whole / Cut'], required: true },
    hsCode: { type: String, default: '1211.90' },
    activeCompounds: { type: String, default: '100% Pure Whole Plant' },
    certifications: [{ type: String }],
    applications: [{ type: String }],
    gradeOptions: [
      {
        name: String,
        multiplier: Number,
        potencyNote: String,
      },
    ],
    shortDescription: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    imageAlt: { type: String, required: true },
    shelfLife: { type: String, required: true },
    moqKg: { type: Number, required: true, min: 1 },
    pricePerKg: { type: Number, required: true, min: 1 },
    moisturePercent: { type: String, required: true },
    meshOrSize: { type: String, required: true },
    rehydrationRatio: { type: String, required: true },
    freshEquivalentFactor: { type: Number, required: true, default: 8 },
    waterPer100gMl: { type: Number, required: true, default: 450 },
    servingsPer100g: { type: Number, required: true, default: 25 },
    origin: { type: String, default: 'NPOP Certified Organic Farms, India' },
    uses: [{ type: String }],
    packagingOptions: [{ type: String }],
    inStock: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    // true = specs/prices are placeholders awaiting real data; hidden prices on the public site
    needsReview: { type: Boolean, default: false },
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const blogCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true }
);

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Content kind shown in the admin Content Studio and as a public filter — independent of category (topic).
    type: { type: String, enum: ['Blog', 'Article'], default: 'Blog' },
    // Free-text topic, managed dynamically via the BlogCategory collection (Add Category / Category List).
    category: { type: String, required: true, trim: true },
    coverImage: { type: String, required: true },
    coverImageAlt: { type: String, required: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    tags: [{ type: String }],
    author: { type: String, default: 'NutraGen Botanical Research Team' },
    readingTime: { type: String, default: '5 min read' },
    status: { type: String, enum: ['Published', 'Draft'], default: 'Published' },
    publishDate: { type: Date, default: Date.now },
    scheduleDate: { type: Date, default: null },
    views: { type: Number, default: 0 },
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
    focusKeyword: { type: String, default: '' },
    canonicalUrl: { type: String, default: '' },
    ogImage: { type: String, default: '' },
  },
  { timestamps: true }
);

const enquirySchema = new mongoose.Schema(
  {
    enquiryCode: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    companyName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    productInterest: { type: String, required: true },
    quantity: { type: String, required: true },
    message: { type: String, default: '' },
    status: { type: String, enum: ['New', 'Contacted', 'Qualified', 'Closed'], default: 'New' },
    assignedTo: { type: String, default: '' },
    followUpAt: { type: Date, default: null },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
);

const quoteSchema = new mongoose.Schema(
  {
    quoteCode: { type: String, required: true, unique: true },
    companyName: { type: String, required: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    destination: { type: String, enum: ['India', 'Export'], required: true },
    incoterm: { type: String, default: 'FOB Nhava Sheva' },
    packaging: { type: String, required: true },
    currency: { type: String, default: 'USD' },
    fxRate: { type: Number, default: 0.0119 },
    contractDiscountPct: { type: Number, default: 0 },
    items: [
      {
        productId: String,
        productName: String,
        form: String,
        grade: String,
        quantityKg: Number,
        unitPriceInr: Number,
        lineTotalInr: Number,
      },
    ],
    subtotalInr: { type: Number, required: true },
    gstInr: { type: Number, required: true },
    shippingInr: { type: Number, required: true },
    totalEstimatedInr: { type: Number, required: true },
    savingsVsFreshInr: { type: Number, default: 0 },
    deliveryTimeline: { type: String, required: true },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Quoted', 'Approved'], default: 'Pending' },
    // Shipment progress + downloadable documents shown to the buyer in their portal
    fulfilment: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const sampleOrderSchema = new mongoose.Schema(
  {
    sampleCode: { type: String, required: true, unique: true },
    companyName: { type: String, required: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    country: { type: String, required: true },
    shippingAddress: { type: String, required: true },
    selectedProducts: [{ type: String }],
    courierMethod: { type: String, default: 'DHL Express Air (3-5 Days)' },
    feeUsd: { type: Number, default: 99 },
    paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
    trackingNumber: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Requested', 'Dispatched', 'Delivered'], default: 'Requested' },
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    buyerName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, default: 'India' },
    items: [
      {
        productId: String,
        slug: String,
        name: String,
        image: String,
        packLabel: String,
        grams: Number,
        qty: Number,
        unitPriceInr: Number,
        lineTotalInr: Number,
      },
    ],
    subtotalInr: { type: Number, required: true },
    shippingInr: { type: Number, required: true },
    totalInr: { type: Number, required: true },
    paymentGateway: { type: String, default: 'payu' },
    paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
    payuTxnId: { type: String, default: '' },
    payuPaymentId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
    trackingNumber: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const adminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['super_admin', 'export_sales', 'seo_editor', 'admin'],
      default: 'super_admin',
    },
    tokenVersion: { type: Number, default: 0 },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, default: '' },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const seoSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    siteTitle: { type: String, required: true },
    siteDescription: { type: String, required: true },
    defaultOgImage: { type: String, default: '' },
    googleAnalyticsId: { type: String, default: '' },
    gscVerificationCode: { type: String, default: '' },
    bingVerificationCode: { type: String, default: '' },
    robotsTxt: { type: String, required: true },
    contactPhone: { type: String, default: '+91 96946 98030' },
    contactEmail: { type: String, default: 'exports@nutragenagrotech.com' },
    whatsappNumber: { type: String, default: '919694698030' },
    manufacturingAddress: {
      type: String,
      default: '96, Main Choraha, Raipuria, Pali, Rajasthan, India',
    },
    corporateAddress: {
      type: String,
      default: '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
    },
    officeAddress: {
      type: String,
      default: '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur, Ahmedabad, Gujarat, India',
    },
    gstPlaceholder: { type: String, default: '27AABCN0000A1Z5 (Placeholder)' },
    cinPlaceholder: { type: String, default: 'U15100MH2026PTC000000 (Placeholder)' },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: { type: String, default: '' },
    details: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true }
);

const batchRecordSchema = new mongoose.Schema(
  {
    batchCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    productName: { type: String, required: true },
    packingDate: { type: String, required: true },
    expiryDate: { type: String, required: true },
    moisturePercent: { type: String, required: true },
    microbialCount: { type: String, default: 'Within USP / EU / FSSAI Limits' },
    farmOrigin: { type: String, required: true },
    labReportId: { type: String, required: true },
    qcStatus: { type: String, enum: ['PASSED', 'HOLD'], default: 'PASSED' },
  },
  { timestamps: true }
);

const customBlendSchema = new mongoose.Schema(
  {
    blendCode: { type: String, required: true, unique: true },
    companyName: { type: String, required: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    components: [
      {
        productName: String,
        percentage: Number,
      },
    ],
    format: { type: String, required: true },
    packaging: { type: String, required: true },
    quantityKg: { type: Number, required: true },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Formulating', 'Quoted'], default: 'Pending' },
  },
  { timestamps: true }
);

const buyerUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    companyName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, default: '' },
    country: { type: String, default: 'United States' },
    contractDiscountPct: { type: Number, default: 0, min: 0, max: 35 },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, default: 0 },
    // Saved product slugs (buyer portal wishlist)
    wishlist: [{ type: String }],
  },
  { timestamps: true }
);

const crmItemSchema = new mongoose.Schema(
  {
    customerEmail: { type: String, required: true, lowercase: true, index: true },
    type: { type: String, enum: ['note', 'task', 'tag'], required: true },
    text: { type: String, required: true },
    dueAt: { type: Date, default: null },
    done: { type: Boolean, default: false },
    createdBy: { type: String, default: '' },
  },
  { timestamps: true }
);

const messageSchema = new mongoose.Schema(
  {
    buyerEmail: { type: String, required: true, lowercase: true, index: true },
    buyerName: { type: String, default: '' },
    companyName: { type: String, default: '' },
    // Optional link to a quote/order code, e.g. QT-XXXX
    reference: { type: String, default: '' },
    from: { type: String, enum: ['buyer', 'team'], required: true },
    senderName: { type: String, default: '' },
    text: { type: String, required: true },
    readByTeam: { type: Boolean, default: false },
    readByBuyer: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const plantTourSchema = new mongoose.Schema(
  {
    tourCode: { type: String, required: true, unique: true },
    companyName: { type: String, required: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    facility: { type: String, default: 'Raipuria Pali Manufacturing Unit (WhatsApp Video)' },
    preferredDate: { type: String, required: true },
    preferredSlot: { type: String, required: true },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Requested', 'Confirmed', 'Completed'], default: 'Requested' },
  },
  { timestamps: true }
);

export const Models = {
  Product: mongoose.models.Product || mongoose.model('Product', productSchema),
  Blog: mongoose.models.Blog || mongoose.model('Blog', blogSchema),
  BlogCategory: mongoose.models.BlogCategory || mongoose.model('BlogCategory', blogCategorySchema),
  Enquiry: mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema),
  Quote: mongoose.models.Quote || mongoose.model('Quote', quoteSchema),
  SampleOrder: mongoose.models.SampleOrder || mongoose.model('SampleOrder', sampleOrderSchema),
  Order: mongoose.models.Order || mongoose.model('Order', orderSchema),
  CustomBlend: mongoose.models.CustomBlend || mongoose.model('CustomBlend', customBlendSchema),
  PlantTour: mongoose.models.PlantTour || mongoose.model('PlantTour', plantTourSchema),
  BuyerUser: mongoose.models.BuyerUser || mongoose.model('BuyerUser', buyerUserSchema),
  AdminUser: mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema),
  SeoSettings: mongoose.models.SeoSettings || mongoose.model('SeoSettings', seoSettingsSchema),
  AuditLog: mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema),
  CrmItem: mongoose.models.CrmItem || mongoose.model('CrmItem', crmItemSchema),
  Message: mongoose.models.Message || mongoose.model('Message', messageSchema),
  BatchRecord: mongoose.models.BatchRecord || mongoose.model('BatchRecord', batchRecordSchema),
};
