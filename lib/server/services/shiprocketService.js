// Shiprocket API authentication service with in-memory token caching.
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'node:path';

const SHIPROCKET_LOGIN_URL = 'https://apiv2.shiprocket.in/v1/external/auth/login';
const SHIPROCKET_PICKUP_URL = 'https://apiv2.shiprocket.in/v1/external/settings/company/pickup';
const SHIPROCKET_SERVICEABILITY_URL = 'https://apiv2.shiprocket.in/v1/external/courier/serviceability/';
const SHIPROCKET_CREATE_ORDER_URL = 'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc';
const SHIPROCKET_ASSIGN_AWB_URL = 'https://apiv2.shiprocket.in/v1/external/courier/assign/awb';
const DEFAULT_TTL_MS = 9 * 24 * 60 * 60 * 1000; // Shiprocket tokens last 10 days; refresh at 9 days
const EXPIRY_BUFFER_MS = 5 * 60 * 1000; // 5-minute safety buffer

const G = globalThis;
const cache = G.__hbhShiprocketAuth || (G.__hbhShiprocketAuth = { token: null, expiresAt: 0, pending: null });

function loadEnvIfNeeded() {
  if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD || !process.env.SHIPROCKET_PICKUP_LOCATION) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true });
  }
}

/**
 * Returns the configured Shiprocket pickup location nickname from process.env.SHIPROCKET_PICKUP_LOCATION.
 */
export function getShiprocketPickupLocation() {
  loadEnvIfNeeded();
  const pickupLocation = (process.env.SHIPROCKET_PICKUP_LOCATION || '').trim();
  if (!pickupLocation) {
    throw new ShiprocketAuthError('Shiprocket pickup location is not configured.', 500);
  }
  return pickupLocation;
}

function jwtExpiryMs(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const payload = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export class ShiprocketAuthError extends Error {
  constructor(publicMessage, status = 502) {
    super(publicMessage);
    this.publicMessage = publicMessage;
    this.status = status;
  }
}

export function clearShiprocketToken() {
  cache.token = null;
  cache.expiresAt = 0;
}

/**
 * Returns a valid Shiprocket bearer token, reusing the cached token until near expiry.
 */
export async function getShiprocketToken({ forceRefresh = false } = {}) {
  if (!forceRefresh && cache.token && Date.now() < cache.expiresAt - EXPIRY_BUFFER_MS) {
    return cache.token;
  }

  if (cache.pending) {
    return cache.pending;
  }

  loadEnvIfNeeded();
  const email = (process.env.SHIPROCKET_EMAIL || '').trim();
  const password = process.env.SHIPROCKET_PASSWORD || '';

  if (!email || !password) {
    throw new ShiprocketAuthError('Shiprocket credentials are not configured.', 500);
  }

  cache.pending = (async () => {
    try {
      const res = await axios.post(
        SHIPROCKET_LOGIN_URL,
        { email, password },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const token = res?.data?.token;
      if (!token || typeof token !== 'string') {
        throw new ShiprocketAuthError('Shiprocket authentication failed.', 502);
      }

      const expMs = jwtExpiryMs(token);
      cache.token = token;
      cache.expiresAt = expMs && expMs > Date.now() ? expMs : Date.now() + DEFAULT_TTL_MS;
      return token;
    } catch (err) {
      clearShiprocketToken();
      if (err instanceof ShiprocketAuthError) throw err;
      const status = err?.response?.status;
      if (status === 401 || status === 403 || status === 422) {
        throw new ShiprocketAuthError('Shiprocket authentication failed. Please check your API user credentials.', 401);
      }
      throw new ShiprocketAuthError('Unable to reach Shiprocket authentication service.', 502);
    } finally {
      cache.pending = null;
    }
  })();

  return cache.pending;
}

/**
 * Fetch saved Shiprocket pickup locations (read-only).
 */
export async function getShiprocketPickupLocations() {
  const fetchWithToken = async token => axios.get(SHIPROCKET_PICKUP_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });

  let token = await getShiprocketToken();
  let res;
  try {
    res = await fetchWithToken(token);
  } catch (err) {
    if (err?.response?.status === 401) {
      clearShiprocketToken();
      token = await getShiprocketToken({ forceRefresh: true });
      try {
        res = await fetchWithToken(token);
      } catch (retryErr) {
        throw new ShiprocketAuthError('Unable to fetch Shiprocket pickup locations.', retryErr?.response?.status || 502);
      }
    } else if (err instanceof ShiprocketAuthError) {
      throw err;
    } else {
      throw new ShiprocketAuthError('Unable to reach Shiprocket pickup locations service.', 502);
    }
  }

  const rawList = Array.isArray(res?.data?.data?.shipping_address)
    ? res.data.data.shipping_address
    : (Array.isArray(res?.data?.data) ? res.data.data : []);

  return rawList.map(loc => ({
    id: loc.id ?? null,
    pickup_location: loc.pickup_location || '',
    address: [loc.address, loc.address_2].filter(Boolean).join(', '),
    city: loc.city || '',
    state: loc.state || '',
    pin_code: loc.pin_code || ''
  }));
}

/**
 * Resolve the configured pickup location's PIN code from Shiprocket (never hardcoded).
 */
export async function resolvePickupLocationDetails() {
  const nickname = getShiprocketPickupLocation();
  const locations = await getShiprocketPickupLocations();
  const match = locations.find(
    l => String(l.pickup_location || '').trim().toLowerCase() === nickname.toLowerCase()
  );
  if (!match) {
    throw new ShiprocketAuthError(`Configured Shiprocket pickup location "${nickname}" was not found.`, 500);
  }
  const pin = String(match.pin_code || '').trim();
  if (!/^[1-9]\d{5}$/.test(pin)) {
    throw new ShiprocketAuthError(`Shiprocket pickup location "${nickname}" has an invalid PIN code.`, 500);
  }
  return {
    pickupLocation: match.pickup_location,
    pickupPostcode: pin,
    pickup: {
      location: match.pickup_location,
      address: match.address || '',
      city: match.city || '',
      state: match.state || '',
      pinCode: pin
    }
  };
}

/**
 * Check available Shiprocket couriers for an order (read-only).
 */
export async function checkShiprocketServiceability({ deliveryPostcode, weight, length, breadth, height, cod }) {
  const { pickupLocation, pickupPostcode, pickup } = await resolvePickupLocationDetails();

  const callServiceability = async token => axios.get(SHIPROCKET_SERVICEABILITY_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    params: {
      pickup_postcode: pickupPostcode,
      delivery_postcode: String(deliveryPostcode).trim(),
      cod: cod ? 1 : 0,
      weight: Number(weight),
      length: Number(length),
      breadth: Number(breadth),
      height: Number(height)
    },
    timeout: 15000
  });

  let token = await getShiprocketToken();
  let res;
  try {
    res = await callServiceability(token);
  } catch (err) {
    if (err?.response?.status === 401) {
      clearShiprocketToken();
      token = await getShiprocketToken({ forceRefresh: true });
      try {
        res = await callServiceability(token);
      } catch (retryErr) {
        const msg = retryErr?.response?.data?.message || 'Unable to check Shiprocket courier serviceability.';
        throw new ShiprocketAuthError(msg, retryErr?.response?.status || 502);
      }
    } else if (err instanceof ShiprocketAuthError) {
      throw err;
    } else {
      const status = err?.response?.status || 502;
      const msg = err?.response?.data?.message || 'Unable to reach Shiprocket serviceability service.';
      throw new ShiprocketAuthError(msg, status);
    }
  }

  const list = Array.isArray(res?.data?.data?.available_courier_companies)
    ? res.data.data.available_courier_companies
    : [];

  const couriers = list.map(c => ({
    courierId: c.courier_company_id ?? c.id ?? null,
    courierName: c.courier_name || '',
    freightCharge: Number(c.rate ?? c.freight_charge ?? 0),
    codCharges: c.cod_charges != null && Number.isFinite(Number(c.cod_charges)) ? Number(c.cod_charges) : null,
    etd: c.etd || (c.estimated_delivery_days ? `${c.estimated_delivery_days} days` : ''),
    estimatedDeliveryDays: c.estimated_delivery_days ?? null
  }));

  return { pickupLocation, pickupPostcode, pickup, couriers };
}

async function callShiprocketWithRetry(requestFn, fallbackMsg) {
  let token = await getShiprocketToken();
  try {
    return await requestFn(token);
  } catch (err) {
    if (err?.response?.status === 401) {
      clearShiprocketToken();
      token = await getShiprocketToken({ forceRefresh: true });
      try {
        return await requestFn(token);
      } catch (retryErr) {
        const msg = retryErr?.response?.data?.message || fallbackMsg;
        throw new ShiprocketAuthError(msg, retryErr?.response?.status || 502);
      }
    }
    if (err instanceof ShiprocketAuthError) throw err;
    const status = err?.response?.status || 502;
    const msg = err?.response?.data?.message || fallbackMsg;
    throw new ShiprocketAuthError(msg, status);
  }
}

/**
 * Create an adhoc order & shipment in Shiprocket.
 */
export async function createShiprocketOrder(payload) {
  const res = await callShiprocketWithRetry(
    token => axios.post(SHIPROCKET_CREATE_ORDER_URL, payload, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      timeout: 20000
    }),
    'Unable to create Shiprocket shipment.'
  );

  const orderId = res?.data?.order_id;
  const shipmentId = res?.data?.shipment_id;
  if (!orderId || !shipmentId) {
    throw new ShiprocketAuthError(res?.data?.message || 'Shiprocket did not return an order or shipment ID.', 502);
  }
  return {
    shiprocketOrderId: String(orderId),
    shiprocketShipmentId: String(shipmentId)
  };
}

/**
 * Assign an AWB to an existing Shiprocket shipment using the selected courier ID.
 */
export async function assignShiprocketAwb({ shipmentId, courierId }) {
  const res = await callShiprocketWithRetry(
    token => axios.post(
      SHIPROCKET_ASSIGN_AWB_URL,
      { shipment_id: shipmentId, courier_id: courierId },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, timeout: 20000 }
    ),
    'Unable to assign Shiprocket AWB.'
  );

  const awbData = res?.data?.response?.data || res?.data?.data || res?.data || {};
  const awbCode = awbData?.awb_code;
  if (!awbCode) {
    throw new ShiprocketAuthError(
      awbData?.message || res?.data?.message || 'Shiprocket did not return an AWB code for the selected courier.',
      502
    );
  }
  return {
    awbCode: String(awbCode),
    courierName: String(awbData?.courier_name || ''),
    courierId: Number(awbData?.courier_company_id ?? courierId)
  };
}
