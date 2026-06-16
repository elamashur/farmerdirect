import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.BILLPLZ_API_KEY || '';
const collectionId = process.env.BILLPLZ_COLLECTION_ID || '';
const xSignatureKey = process.env.BILLPLZ_X_SIGNATURE || '';

// In Node.js, we can check if it's sandbox or production
const isProduction = process.env.NODE_ENV === 'production';
const BILLPLZ_API_URL = isProduction 
  ? 'https://www.billplz.com/api/v3'
  : 'https://www.billplz-sandbox.com/api/v3';

// Generate Basic Auth header
const getAuthHeaders = () => {
  const token = Buffer.from(`${apiKey}:`).toString('base64');
  return {
    'Authorization': `Basic ${token}`,
    'Content-Type': 'application/json',
  };
};

/**
 * Create a new bill via Billplz
 * @param {object} params
 * @param {string} params.orderId - The order ID
 * @param {number} params.amount - Amount in RM (will be converted to cents for Billplz)
 * @param {string} params.buyerName - Buyer full name
 * @param {string} params.buyerEmail - Buyer email
 * @param {string} params.buyerPhone - Buyer mobile phone number
 * @param {string} params.description - Bill description
 * @param {string} params.callbackUrl - URL where Billplz posts payment status (webhook)
 * @param {string} params.redirectUrl - URL where Billplz redirects the user after payment
 */
export async function createBill({
  orderId,
  amount,
  buyerName,
  buyerEmail,
  buyerPhone,
  description,
  callbackUrl,
  redirectUrl
}) {
  try {
    // Billplz amount is in cents, e.g. RM1.00 = 100 cents
    const amountInCents = Math.round(parseFloat(amount) * 100);

    const payload = {
      collection_id: collectionId,
      email: buyerEmail || 'buyer@farmdirect.my',
      mobile: buyerPhone || '',
      name: buyerName || 'FarmDirect Buyer',
      amount: amountInCents,
      callback_url: callbackUrl,
      redirect_url: redirectUrl,
      description: `${description} (Order ID: ${orderId})`,
      metadata: {
        order_id: orderId,
      },
    };

    console.log(`Sending bill creation request to Billplz API: ${BILLPLZ_API_URL}/bills`, payload);

    const response = await axios.post(`${BILLPLZ_API_URL}/bills`, payload, {
      headers: getAuthHeaders(),
    });

    if (response.data && response.data.id) {
      return {
        billId: response.data.id,
        billUrl: response.data.url,
        data: response.data,
      };
    } else {
      throw new Error('Unexpected response format from Billplz');
    }
  } catch (error) {
    console.error('Error in Billplz createBill:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || error.message || 'Billplz payment creation failed');
  }
}

/**
 * Fetch a bill's status from Billplz
 * @param {string} billId - The Billplz bill ID
 */
export async function getBillStatus(billId) {
  try {
    const response = await axios.get(`${BILLPLZ_API_URL}/bills/${billId}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    console.error(`Error in Billplz getBillStatus for bill ${billId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || error.message || 'Failed to fetch bill status');
  }
}

/**
 * Verify Billplz callback request signature to ensure it's authentic.
 * Expects a flat object of the POST request body.
 * @param {object} callbackData - The parsed body of the callback request (URL encoded / JSON)
 * @param {string} signatureHeader - Optional, signature from request header if not in body
 * @returns {boolean} True if signature is valid
 */
export function verifyCallback(callbackData, signatureHeader = '') {
  try {
    // The signature can be in the body (x_signature) or in the header (X-Signature)
    const providedSignature = callbackData.x_signature || signatureHeader;
    if (!providedSignature) {
      console.warn('No x_signature or header signature found for Billplz callback verification');
      return false;
    }

    // Filter out x_signature itself and sort keys alphabetically case-insensitive
    const keys = Object.keys(callbackData)
      .filter(key => key !== 'x_signature')
      .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

    // Construct the string to sign: key1:value1|key2:value2|...
    const stringToSign = keys
      .map(key => {
        const value = callbackData[key];
        // Ensure null/undefined values are handled appropriately (empty string)
        const valStr = (value === null || value === undefined) ? '' : String(value);
        return `${key}:${valStr}`;
      })
      .join('|');

    console.log('Billplz String to Sign:', stringToSign);

    const calculatedSignature = crypto
      .createHmac('sha256', xSignatureKey)
      .update(stringToSign)
      .digest('hex');

    // Use timing safe comparison
    const bufferCalculated = Buffer.from(calculatedSignature, 'hex');
    const bufferProvided = Buffer.from(providedSignature, 'hex');

    if (bufferCalculated.length !== bufferProvided.length) {
      console.warn('Billplz callback signature length mismatch');
      return false;
    }

    const isMatch = crypto.timingSafeEqual(bufferCalculated, bufferProvided);
    if (!isMatch) {
      console.warn(`Billplz signature mismatch. Calculated: ${calculatedSignature}, Provided: ${providedSignature}`);
    }

    return isMatch;
  } catch (err) {
    console.error('Error verifying Billplz callback signature:', err);
    return false;
  }
}
