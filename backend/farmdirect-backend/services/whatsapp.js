const axios = require('axios');

const WA_API_URL = `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

async function sendWhatsApp(to, message) {
  if (!process.env.WHATSAPP_API_KEY) {
    console.log(`[WhatsApp MOCK] To: ${to} | Message: ${message}`);
    return { success: true, mock: true };
  }

  try {
    const response = await axios.post(
      WA_API_URL,
      {
        messaging_product: 'whatsapp',
        to: to.replace(/\D/g, ''), // strip non-digits
        type: 'text',
        text: { body: message }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return { success: true, data: response.data };
  } catch (err) {
    console.error('WhatsApp send error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

// Notification templates in Bahasa Malaysia
const templates = {
  newOrder: (buyerName, amount, orderId) =>
    `🌱 *FarmDirect* - Pesanan Baharu!\n\nPesanan dari *${buyerName}* - RM ${amount}\nID Pesanan: ${orderId}\n\nSila sahkan pesanan anda dalam apl. Terima kasih!`,

  paymentConfirmed: (orderId, amount) =>
    `✅ *FarmDirect* - Pembayaran Diterima!\n\nPembayaran RM ${amount} untuk pesanan ${orderId} telah diterima.\nSila hantar pesanan anda secepat mungkin.`,

  orderConfirmed: (farmName, orderId) =>
    `✅ *FarmDirect* - Pesanan Disahkan!\n\nPesanan anda telah disahkan oleh *${farmName}*.\nID Pesanan: ${orderId}\n\nKami akan maklumkan apabila pesanan dihantar.`,

  orderDispatched: (orderId, deliveryDate) =>
    `🚐 *FarmDirect* - Pesanan Sedang Dihantar!\n\nPesanan ${orderId} sedang dalam perjalanan.\nTarikh penghantaran: ${deliveryDate}\n\nSila pastikan ada orang di premis untuk menerima penghantaran.`,

  orderDelivered: (orderId) =>
    `🎉 *FarmDirect* - Pesanan Selesai!\n\nPesanan ${orderId} telah berjaya dihantar.\nTerima kasih kerana menggunakan FarmDirect!\n\nSila beri penilaian anda dalam apl.`
};

module.exports = { sendWhatsApp, templates };
