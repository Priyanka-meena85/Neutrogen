import PDFDocument from 'pdfkit';
import { formatCurrencyAmount } from './fxService.js';

const BRAND = {
  forest: '#0B3D2E',
  leaf: '#2A8F65',
  harvest: '#D4AF37',
  text: '#111111',
  muted: '#4A5550',
};

const PDF_LABELS = {
  en: {
    proformaSub: 'OFFICIAL B2B PROFORMA ESTIMATE',
    buyerTitle: 'Buyer & Dispatch Summary',
    itemsTitle: 'Itemized Botanical Line Items',
    tdsSub: 'TECHNICAL DATA SHEET (TDS)',
    complianceHeading: 'Export Compliance Included:',
  },
  de: {
    proformaSub: 'OFFIZIELLE B2B PROFORMA-KALKULATION',
    buyerTitle: 'Käufer- & Versandübersicht',
    itemsTitle: 'Aufgeschlüsselte Bio-Botanical Positionen',
    tdsSub: 'TECHNISCHES DATENBLATT (TDS)',
    complianceHeading: 'Enthaltene Export-Zertifikate:',
  },
  es: {
    proformaSub: 'COTIZACIÓN PROFORMA B2B OFICIAL',
    buyerTitle: 'Resumen de Comprador y Despacho',
    itemsTitle: 'Detalle de Botánicos Orgánicos',
    tdsSub: 'FICHA TÉCNICA DE ESPECIFICACIONES (TDS)',
    complianceHeading: 'Cumplimiento de Exportación Incluido:',
  },
};

function getLabels(lang) {
  return PDF_LABELS[lang] || PDF_LABELS.en;
}

function drawHeader(doc, subtitle) {
  doc.rect(0, 0, doc.page.width, 92).fill(BRAND.forest);
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text('NEUTRAZINE AGROTEC PRIVATE LIMITED', 48, 26);
  doc
    .fillColor(BRAND.harvest)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('PRESERVING NATURE. DELIVERING QUALITY. • ORGANIC BOTANICALS & SUPERFOODS', 48, 50);
  doc.fillColor('#DCE8E2').font('Helvetica').fontSize(9).text(subtitle, 48, 66);
  doc.moveDown(3);
  doc.y = 112;
}

function drawFooter(doc) {
  const y = doc.page.height - 54;
  doc.moveTo(48, y - 8).lineTo(doc.page.width - 48, y - 8).strokeColor('#D8E2DD').stroke();
  doc
    .fillColor(BRAND.muted)
    .font('Helvetica')
    .fontSize(8)
    .text(
      'Neutrazine Agrotec Private Limited (NutroGen Agro) • Mfg: 96, Main Choraha, Raipuria, Pali, Rajasthan • Corp: 8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur, Ahmedabad • +91 79845 07975',
      48,
      y,
      { align: 'center', width: doc.page.width - 96 }
    );
}

function buildProformaDocument(doc, quote, lang = 'en') {
  const L = getLabels(lang);
  drawHeader(doc, `${L.proformaSub} • REF: ${quote.quoteCode}`);

  const fxCurrency = quote.currency || 'USD';
  const fxRates = { [fxCurrency]: quote.fxRate || (fxCurrency === 'INR' ? 1 : 0.0119), INR: 1 };

  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(13).text(L.buyerTitle);
  doc.moveDown(0.4);
  doc.fillColor(BRAND.text).font('Helvetica').fontSize(10);
  doc.text(`Company: ${quote.companyName}`);
  doc.text(`Contact: ${quote.contactName} (${quote.email} | ${quote.phone})`);
  doc.text(`Destination: ${quote.destination} • Incoterm: ${quote.incoterm || 'FOB Nhava Sheva'}`);
  doc.text(`Packaging Format: ${quote.packaging} • Dispatch Timeline: ${quote.deliveryTimeline}`);
  if (quote.contractDiscountPct > 0) {
    doc.fillColor(BRAND.leaf).text(`Negotiated Buyer Contract Tier Applied: ${quote.contractDiscountPct}% Off`);
    doc.fillColor(BRAND.text);
  }
  doc.text(`Locked Quote Currency: ${fxCurrency} (Base Rate: 1 INR = ${fxRates[fxCurrency]} ${fxCurrency})`);
  doc.moveDown(1);

  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(12).text(L.itemsTitle);
  doc.moveDown(0.5);

  const startY = doc.y;
  doc.rect(48, startY, doc.page.width - 96, 22).fill(BRAND.forest);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
  doc.text('Product & Grade', 56, startY + 6, { width: 220 });
  doc.text('Qty (kg)', 280, startY + 6, { width: 65, align: 'right' });
  doc.text('Unit Rate', 355, startY + 6, { width: 85, align: 'right' });
  doc.text('Line Total', 450, startY + 6, { width: 90, align: 'right' });

  let y = startY + 28;
  for (const item of quote.items || []) {
    doc.fillColor(BRAND.text).font('Helvetica-Bold').fontSize(9);
    doc.text(`${item.productName}${item.grade ? ` (${item.grade})` : ''}`, 56, y, { width: 220 });
    doc.font('Helvetica');
    doc.text(String(item.quantityKg), 280, y, { width: 65, align: 'right' });
    doc.text(formatCurrencyAmount(item.unitPriceInr, fxCurrency, fxRates), 355, y, {
      width: 85,
      align: 'right',
    });
    doc.text(formatCurrencyAmount(item.lineTotalInr, fxCurrency, fxRates), 450, y, {
      width: 90,
      align: 'right',
    });
    y += 22;
    doc.moveTo(48, y - 4).lineTo(doc.page.width - 48, y - 4).strokeColor('#E6ECE8').stroke();
  }

  doc.y = y + 12;
  doc.fillColor(BRAND.text).font('Helvetica').fontSize(10);
  doc.text(`Subtotal: ${formatCurrencyAmount(quote.subtotalInr, fxCurrency, fxRates)}`, { align: 'right' });
  doc.text(`GST / Export LUT: ${formatCurrencyAmount(quote.gstInr, fxCurrency, fxRates)}`, { align: 'right' });
  doc.text(`Est. Freight & Handling: ${formatCurrencyAmount(quote.shippingInr, fxCurrency, fxRates)}`, {
    align: 'right',
  });
  doc.moveDown(0.3);
  doc
    .fillColor(BRAND.harvest)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text(`Total Estimated: ${formatCurrencyAmount(quote.totalEstimatedInr, fxCurrency, fxRates)}`, {
      align: 'right',
    });

  doc.moveDown(1.5);
  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(10).text(L.complianceHeading);
  doc
    .fillColor(BRAND.muted)
    .font('Helvetica')
    .fontSize(9)
    .text(
      '• Batch-specific Certificate of Analysis (Moisture, Granulation, HPLC Actives & ICP-MS Heavy Metals)\n• Phytosanitary Certificate, Certificate of Origin, and USDA/EU Organic Transaction Certificate (as applicable)\n• EtO-Free Superheated Steam Sterilization Declaration & Non-Irradiated Statement'
    );

  drawFooter(doc);
}

export function streamProformaPdf(res, quote, lang = 'en') {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Neutrazine-Proforma-${quote.quoteCode}.pdf"`);
  doc.pipe(res);
  buildProformaDocument(doc, quote, lang);
  doc.end();
}

export function generateProformaPdfBuffer(quote, lang = 'en') {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    buildProformaDocument(doc, quote, lang);
    doc.end();
  });
}

export function streamTdsPdf(res, product, lang = 'en') {
  const L = getLabels(lang);
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Neutrazine-TDS-${product.slug}.pdf"`);
  doc.pipe(res);

  drawHeader(doc, `${L.tdsSub} • HS CODE: ${product.hsCode || '1211.90'}`);

  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(18).text(product.name);
  if (product.botanicalName) {
    doc.fillColor(BRAND.leaf).font('Helvetica-Oblique').fontSize(11).text(`Botanical Name: ${product.botanicalName}`);
  }
  doc.moveDown(0.6);
  doc.fillColor(BRAND.text).font('Helvetica').fontSize(10).text(product.description);
  doc.moveDown(1);

  const specs = [
    ['Category / Form', `${product.category} (${product.form})`],
    ['Export HS Code', product.hsCode || '1211.90'],
    ['Active Compounds', product.activeCompounds || '100% Pure Whole Plant'],
    ['Residual Moisture', product.moisturePercent],
    ['Particle Mesh / Size', product.meshOrSize],
    ['Fresh Equivalent Ratio', product.rehydrationRatio],
    ['Ambient Shelf Life', product.shelfLife],
    ['Minimum Order (MOQ)', `${product.moqKg} kg`],
    ['Origin', product.origin],
    ['Sterilization Method', 'EtO-Free Superheated Steam (Non-Irradiated)'],
    ['Heavy Metals (ICP-MS)', 'Lead < 0.5 ppm | Arsenic < 0.5 ppm | Cadmium < 0.3 ppm | Mercury < 0.1 ppm'],
    ['Microbiological Limits', 'TPC < 50,000 CFU/g | Yeast & Mold < 500 CFU/g | Salmonella & E. coli: Absent'],
    ['Certifications', (product.certifications || []).join(', ')],
    ['Packaging Options', (product.packagingOptions || []).join(', ')],
  ];

  let y = doc.y;
  for (const [label, val] of specs) {
    if (y > doc.page.height - 95) {
      doc.addPage();
      y = 50;
    }
    doc.rect(48, y, 165, 22).fill('#F2F6F4');
    doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(9).text(label, 54, y + 6, { width: 155 });
    doc.fillColor(BRAND.text).font('Helvetica').fontSize(9).text(String(val || ''), 222, y + 6, { width: 320 });
    y += 24;
  }

  drawFooter(doc);
  doc.end();
}

export function streamCompliancePdf(res, docInfo) {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Neutrazine-Compliance-${docInfo.id}.pdf"`);
  doc.pipe(res);

  drawHeader(doc, `EXPORT COMPLIANCE SPECIMEN DOSSIER • ${docInfo.region}`);

  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(16).text(docInfo.title);
  doc.moveDown(0.4);
  doc.fillColor(BRAND.leaf).font('Helvetica-Bold').fontSize(10).text(`Regulatory Framework: ${docInfo.standard}`);
  doc.moveDown(0.8);
  doc.fillColor(BRAND.text).font('Helvetica').fontSize(10).text(docInfo.summary);
  doc.moveDown(1);

  doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(12).text('Included Lot-Level Controls & Certificates');
  doc.moveDown(0.4);
  for (const bullet of docInfo.checklist || []) {
    doc.fillColor(BRAND.text).font('Helvetica').fontSize(10).text(`✓  ${bullet}`);
    doc.moveDown(0.35);
  }

  doc.moveDown(1);
  doc
    .fillColor(BRAND.muted)
    .font('Helvetica-Oblique')
    .fontSize(9)
    .text(
      'Note: Official signed Transaction Certificates (TC), Batch COAs, and Phytosanitary Certificates are issued per commercial invoice / container lot.'
    );

  drawFooter(doc);
  doc.end();
}

/** Branded product catalogue (all categories). Prices are intentionally "on request". */
export function streamCatalogPdf(res, products = []) {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="Neutrazine-Export-Catalogue.pdf"');
  doc.pipe(res);

  drawHeader(doc, 'EXPORT PRODUCT CATALOGUE • ORGANIC BOTANICALS, EXTRACTS, SPICES, TEAS & SEEDS');
  doc.fillColor(BRAND.text).font('Helvetica').fontSize(10).text(
    'Batch COA, TDS and export documents (TRACES TC, Phytosanitary, COO) are provided with every order. Request pricing and private-label options from our export desk. Specifications are typical values; confirm against the batch COA.'
  );
  doc.moveDown(1);

  const byCategory = new Map();
  for (const p of products) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category).push(p);
  }

  for (const [category, items] of byCategory) {
    if (doc.y > doc.page.height - 140) doc.addPage();
    doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(14).text(category);
    doc.moveDown(0.3);
    for (const p of items) {
      if (doc.y > doc.page.height - 100) doc.addPage();
      const y = doc.y;
      doc.rect(48, y, doc.page.width - 96, 34).fill('#F2F6F4');
      doc.fillColor(BRAND.forest).font('Helvetica-Bold').fontSize(10).text(p.name, 56, y + 5, { width: 250 });
      doc.fillColor(BRAND.muted).font('Helvetica').fontSize(8).text(
        `${p.form || ''} • MOQ ${p.moqKg} kg • Shelf life ${p.shelfLife || '—'}`,
        56,
        y + 20,
        { width: 300 }
      );
      doc.fillColor(BRAND.harvest).font('Helvetica-Bold').fontSize(9).text('Price on request', 400, y + 12, { width: 140, align: 'right' });
      doc.y = y + 38;
    }
    doc.moveDown(0.6);
  }

  drawFooter(doc);
  doc.end();
}
