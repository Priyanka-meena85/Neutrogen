import { env } from '../config/env.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function orderItemsTable(items = []) {
  const rows = items
    .map(
      (it) =>
        `<tr><td style="padding:4px 10px">${esc(it.name)} (${esc(it.packLabel)}) x${esc(it.qty)}</td><td style="padding:4px 10px;text-align:right">₹${esc(it.lineTotalInr)}</td></tr>`
    )
    .join('');
  return `<table style="width:100%;border-collapse:collapse;margin:12px 0">${rows}</table>`;
}

async function sendEmail({ key, from, to, subject, html, attachments = [] }) {
  const emailPayload = { from, to: Array.isArray(to) ? to : [to], subject, html };
  if (attachments.length > 0) {
    emailPayload.attachments = attachments.map((att) => ({
      filename: att.filename,
      content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
    }));
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emailPayload),
  });
  if (!res.ok) {
    throw new Error(`Resend responded ${res.status}`);
  }
}

export async function dispatchExportNotification(eventType, payload, attachments = []) {
  const webhookUrl = process.env.EXPORT_WEBHOOK_URL;
  const resendKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM || 'NutraGen Export Desk <exports@nutragenagrotech.com>';
  // Comma-separated team inboxes that receive an internal alert for every new lead.
  const teamInboxes = (process.env.NOTIFY_TO || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Webhook: forward to Zapier/Make/n8n to fan out to WhatsApp, Slack, CRM, etc.
  if (webhookUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: eventType, timestamp: new Date().toISOString(), data: payload }),
        signal: controller.signal,
      });
      clearTimeout(timer);
    } catch (err) {
      console.warn(`[Notify] Webhook dispatch failed (${eventType}):`, err.message);
    }
  }

  if (!resendKey) return;

  const ref =
    payload?.quoteCode ||
    payload?.sampleCode ||
    payload?.blendCode ||
    payload?.enquiryCode ||
    payload?.orderCode ||
    '';
  const subjectMap = {
    NEW_QUOTE: `NutraGen Proforma Quote Confirmation (${ref})`,
    NEW_SAMPLE_KIT: `NutraGen R&D Sample Kit Request (${ref})`,
    NEW_CUSTOM_BLEND: `NutraGen Custom OEM Formulation Request (${ref})`,
    NEW_ENQUIRY: `NutraGen B2B Trade Enquiry (${ref})`,
    NEW_RESOURCE_REQUEST: 'Your NutraGen export catalogue',
    NEW_ORDER: `Your NutraGen order is confirmed (${ref})`,
    ORDER_PAID: `Payment received for order ${ref}`,
  };
  const buyerName = esc(payload?.contactName || payload?.name || payload?.buyerName || 'Partner');

  // 1) Instant confirmation to the buyer
  if (payload?.email) {
    try {
      let extra;
      if (eventType === 'NEW_ORDER') {
        extra = `${orderItemsTable(payload.items)}
          <p>Subtotal: ₹${esc(payload.subtotalInr)} &nbsp;|&nbsp; Shipping: ${payload.shippingInr ? `₹${esc(payload.shippingInr)}` : 'Free'} &nbsp;|&nbsp; <strong>Total: ₹${esc(payload.totalInr)}</strong></p>
          <p>We'll email you again as soon as your payment is confirmed and your order moves to processing.</p>
          <p><a href="${esc(env.siteUrl)}/order/success?code=${esc(ref)}&email=${encodeURIComponent(payload.email)}" style="color:#D4AF37;font-weight:700">Track your order</a></p>`;
      } else if (eventType === 'ORDER_PAID') {
        extra = `<p>We've received your payment of <strong>₹${esc(payload.totalInr)}</strong>. Your order is now being processed for dispatch.</p>
          <p><a href="${esc(env.siteUrl)}/order/success?code=${esc(ref)}&email=${encodeURIComponent(payload.email)}" style="color:#D4AF37;font-weight:700">Track your order</a></p>`;
      } else if (payload.downloadUrl) {
        extra = `<p><a href="${esc(payload.downloadUrl)}" style="background:#D4AF37;color:#082B20;padding:10px 18px;border-radius:999px;font-weight:700;text-decoration:none">Download your catalogue</a></p><p style="color:#666;font-size:12px">This link is valid for 24 hours.</p>`;
      } else {
        extra = `<p>Our export desk will respond with full documentation and batch COA details within 4 business hours.</p>`;
      }
      await sendEmail({
        key: resendKey,
        from: resendFrom,
        to: payload.email,
        subject: subjectMap[eventType] || 'NutraGen Agro Tech Notification',
        html: `<p>Dear ${buyerName},</p>
          <p>Thank you for contacting <strong>NutraGen Agro Tech Private Limited</strong>.${ref ? ` Your request reference is <strong>${esc(ref)}</strong>.` : ''}</p>
          ${extra}`,
        attachments,
      });
    } catch (err) {
      console.warn(`[Notify] Buyer email failed (${eventType}):`, err.message);
    }
  }

  // 2) Internal alert so a lead is never missed
  if (teamInboxes.length) {
    try {
      const rows = Object.entries(payload || {})
        .filter(([k, v]) => ['name', 'contactName', 'companyName', 'buyerName', 'email', 'phone', 'productInterest', 'quantity', 'destination', 'message', 'resource', 'orderCode', 'totalInr', 'paymentStatus'].includes(k) && v)
        .map(([k, v]) => `<tr><td style="padding:4px 10px;color:#666">${esc(k)}</td><td style="padding:4px 10px"><strong>${esc(v)}</strong></td></tr>`)
        .join('');
      await sendEmail({
        key: resendKey,
        from: resendFrom,
        to: teamInboxes,
        subject: `New lead: ${eventType.replace(/^NEW_/, '').replace(/_/g, ' ')} ${ref}`.trim(),
        html: `<p>A new lead just arrived on the website.</p><table>${rows}</table>`,
      });
    } catch (err) {
      console.warn(`[Notify] Team alert failed (${eventType}):`, err.message);
    }
  }
}
