export async function dispatchExportNotification(eventType, payload, attachments = []) {
  const webhookUrl = process.env.EXPORT_WEBHOOK_URL;
  const resendKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM || 'Neutrazine Export Desk <exports@neutrazineagrotec.com>';

  if (webhookUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: eventType,
          timestamp: new Date().toISOString(),
          data: payload,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
    } catch (err) {
      console.warn(`[Notify] Webhook dispatch failed (${eventType}):`, err.message);
    }
  }

  if (resendKey && payload?.email) {
    try {
      const subjectMap = {
        NEW_QUOTE: `Neutrazine Proforma Quote Confirmation (${payload.quoteCode})`,
        NEW_SAMPLE_KIT: `Neutrazine R&D Sample Kit Request (${payload.sampleCode})`,
        NEW_CUSTOM_BLEND: `Neutrazine Custom OEM Formulation Request (${payload.blendCode})`,
        NEW_ENQUIRY: `Neutrazine B2B Trade Enquiry (${payload.enquiryCode})`,
      };
      const subject = subjectMap[eventType] || `Neutrazine Agrotec Notification`;

      const emailPayload = {
        from: resendFrom,
        to: [payload.email],
        subject,
        html: `<p>Dear ${payload.contactName || payload.name || 'Partner'},</p>
          <p>Thank you for contacting <strong>Neutrazine Agrotec Private Limited</strong>. Your request reference is <strong>${
            payload.quoteCode || payload.sampleCode || payload.blendCode || payload.enquiryCode
          }</strong>.</p>
          <p>Our export desk will respond with full documentation and batch COA details within 4 business hours.</p>`,
      };

      if (attachments.length > 0) {
        emailPayload.attachments = attachments.map((att) => ({
          filename: att.filename,
          content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
        }));
      }

      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailPayload),
      });
    } catch (err) {
      console.warn(`[Notify] Email dispatch failed (${eventType}):`, err.message);
    }
  }
}
