import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const whatsappApiKey = process.env.WHATSAPP_API_KEY || '';
const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';

/**
 * Sends a WhatsApp message using Meta's Cloud API or 360Dialog
 * If API credentials are not set, it logs to the console as a fallback.
 * 
 * @param {string} to - Recipient phone number (e.g. +60123456789)
 * @param {string} text - Message content
 */
export async function sendWhatsApp(to, text) {
  try {
    // Sanitize phone number (remove spacing, dashes, and ensure it has +60 or 60 prefix for Malaysia)
    let formattedTo = to.replace(/[\s\-\(\)]/g, '');
    if (formattedTo.startsWith('0')) {
      formattedTo = '60' + formattedTo.substring(1);
    } else if (formattedTo.startsWith('+')) {
      formattedTo = formattedTo.substring(1);
    }
    
    // Fallback if no credentials
    if (!whatsappApiKey || !phoneNumberId) {
      console.log(`[WhatsApp Mock Notification] To: ${formattedTo} | Message: "${text}"`);
      return { mock: true, status: 'sent', recipient: formattedTo, message: text };
    }

    const url = `https://graph.facebook.com/v17.0/${phoneNumberId}/messages`;
    const payload = {
      messaging_product: 'whatsapp',
      to: formattedTo,
      type: 'text',
      text: { body: text },
    };

    console.log(`Sending WhatsApp message to Meta Cloud API...`, { url, recipient: formattedTo });

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${whatsappApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log(`WhatsApp API Success Response:`, response.data);
    return response.data;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error.response?.data || error.message);
    // Return a failed status but don't crash the server (WhatsApp failure should not block transaction completions)
    return { error: true, message: error.response?.data || error.message };
  }
}

/**
 * Notify farmer that a new order has been placed (awaits confirmation)
 */
export async function notifyFarmerNewOrder(farmerPhone, buyerName, amount, orderId) {
  const shortId = orderId.substring(0, 8).toUpperCase();
  const text = `🌾 Pesanan baharu dari ${buyerName} — RM ${parseFloat(amount).toFixed(2)}. ID Pesanan: ${shortId}. Sila log masuk ke portal untuk sahkan pesanan ini.`;
  return await sendWhatsApp(farmerPhone, text);
}

/**
 * Notify farmer that payment has been received (ready to dispatch)
 */
export async function notifyFarmerPaymentConfirmed(farmerPhone, orderId, amount) {
  const shortId = orderId.substring(0, 8).toUpperCase();
  const amtStr = amount ? ` sebanyak RM ${parseFloat(amount).toFixed(2)}` : '';
  const text = `✅ Pembayaran diterima${amtStr} untuk pesanan ${shortId}. Anda kini boleh menyediakan dan menghantar pesanan tersebut.`;
  return await sendWhatsApp(farmerPhone, text);
}

/**
 * Notify buyer that the farmer has confirmed their order
 */
export async function notifyBuyerOrderConfirmed(buyerPhone, farmName, orderId) {
  const shortId = orderId.substring(0, 8).toUpperCase();
  const text = `✅ Pesanan anda (${shortId}) telah disahkan oleh ${farmName}. Kami akan memaklumkan anda setelah ia dihantar.`;
  return await sendWhatsApp(buyerPhone, text);
}

/**
 * Notify buyer that the order has been dispatched
 */
export async function notifyBuyerDispatched(buyerPhone, farmName, orderId) {
  const shortId = orderId.substring(0, 8).toUpperCase();
  const text = `🚚 Pesanan anda (${shortId}) dari ${farmName} sedang dalam perjalanan untuk penghantaran.`;
  return await sendWhatsApp(buyerPhone, text);
}

/**
 * Notify buyer that the order has been delivered
 */
export async function notifyBuyerDelivered(buyerPhone, farmName, orderId) {
  const shortId = orderId.substring(0, 8).toUpperCase();
  const text = `🎉 Pesanan anda (${shortId}) dari ${farmName} telah selamat sampai dan ditandakan sebagai DITERIMA. Terima kasih kerana menyokong peladang tempatan!`;
  return await sendWhatsApp(buyerPhone, text);
}
