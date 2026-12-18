function isWhatsAppConfigured() {
  return Boolean(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

async function sendWhatsAppStatusUpdate({ phone, customerName, orderNumber, status }) {
  if (!isWhatsAppConfigured()) {
    return {
      configured: false,
      sent: false,
      message: 'WhatsApp Cloud API credentials are not configured in .env',
    };
  }

  const cleanPhone = String(phone).replace(/\D/g, '');
  const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const text = `Namaste ${customerName}! Your order ${orderNumber} at SRI RAMA KIRANA SHOP is now: ${status}.`;

  try {
    const url = `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'text',
        text: { body: text },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return { configured: true, sent: false, message: errBody };
    }
    return { configured: true, sent: true };
  } catch (err) {
    return { configured: true, sent: false, message: err.message };
  }
}

module.exports = { isWhatsAppConfigured, sendWhatsAppStatusUpdate };
