const axios = require('axios');
const crypto = require('crypto');

const BILLPLZ_BASE = process.env.NODE_ENV === 'production'
  ? 'https://www.billplz.com/api/v3'
  : 'https://www.billplz-sandbox.com/api/v3';

const auth = Buffer.from(`${process.env.BILLPLZ_API_KEY}:`).toString('base64');

async function createBill({ name, email, phone, amount, description, orderId, redirectUrl }) {
  if (!process.env.BILLPLZ_API_KEY) {
    // Mock for development
    return {
      success: true,
      mock: true,
      bill_id: `MOCK_${orderId}`,
      url: `${process.env.FRONTEND_URL}/buyer/orders?mock_paid=true&order_id=${orderId}`
    };
  }

  try {
    const res = await axios.post(
      `${BILLPLZ_BASE}/bills`,
      {
        collection_id: process.env.BILLPLZ_COLLECTION_ID,
        email,
        mobile: phone,
        name,
        amount: Math.round(amount * 100), // Billplz uses cents
        callback_url: `${process.env.BACKEND_URL}/api/payments/callback`,
        description: description || `FarmDirect Order ${orderId}`,
        redirect_url: redirectUrl || `${process.env.FRONTEND_URL}/buyer/orders`
      },
      { headers: { Authorization: `Basic ${auth}` } }
    );

    return { success: true, bill_id: res.data.id, url: res.data.url };
  } catch (err) {
    console.error('Billplz createBill error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

async function getBillStatus(billId) {
  try {
    const res = await axios.get(
      `${BILLPLZ_BASE}/bills/${billId}`,
      { headers: { Authorization: `Basic ${auth}` } }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function verifyWebhookSignature(params) {
  if (!process.env.BILLPLZ_X_SIGNATURE) return true; // skip in dev
  const { id, paid_at, paid, x_signature } = params;
  const sourceStr = `${id}${paid_at}${paid}`;
  const hash = crypto.createHmac('sha256', process.env.BILLPLZ_X_SIGNATURE)
    .update(sourceStr)
    .digest('hex');
  return hash === x_signature;
}

module.exports = { createBill, getBillStatus, verifyWebhookSignature };
