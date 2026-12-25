// Razorpay Checkout helpers using Node's built-in fetch and crypto (no external SDK required).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

export function isRazorpayEnabled() {
  return Boolean(config.razorpayKeyId && config.razorpayKeySecret);
}

/**
 * Create a Razorpay Order via REST API (amount in paise).
 */
export async function createRazorpayOrder({ amountPaise, receipt, notes = {} }) {
  if (!isRazorpayEnabled()) throw new Error('Razorpay is not configured.');
  const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: Math.round(amountPaise),
      currency: 'INR',
      receipt: String(receipt || '').slice(0, 40),
      notes
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    const msg = data?.error?.description || data?.error?.reason || 'Could not start Razorpay payment.';
    throw new Error(msg);
  }
  return data;
}

/**
 * Verify Razorpay Checkout payment signature (HMAC-SHA256 of order_id|payment_id).
 */
export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!isRazorpayEnabled() || !orderId || !paymentId || !signature) return false;
  const expected = createHmac('sha256', config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
