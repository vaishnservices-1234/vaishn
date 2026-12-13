import { getSupabaseAdmin } from './supabase';

const BASE = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken: { token: string; expiresAt: number } | null = null;

function getCredentials(): { email: string; password: string } | null {
  const email = process.env.SHIPROCKET_EMAIL?.trim();
  const password = process.env.SHIPROCKET_PASSWORD?.trim();
  if (!email || !password) return null;
  return { email, password };
}

export async function getToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }
  const creds = getCredentials();
  if (!creds) return null;

  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(creds),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Shiprocket login failed (${res.status})`);
  }
  const data = (await res.json()) as { token?: string };
  if (!data?.token) throw new Error('Shiprocket login returned no token');

  // Shiprocket tokens are valid for 10 days; cache for 9 days
  cachedToken = {
    token: data.token,
    expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000,
  };
  return cachedToken.token;
}

async function srFetch(path: string, init: RequestInit = {}, retried = false): Promise<Response> {
  const token = await getToken(retried);
  if (!token) throw new Error('Shiprocket credentials are not configured');

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (res.status === 401 && !retried) {
    cachedToken = null;
    return srFetch(path, init, true);
  }
  return res;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  codAvailable: boolean;
  etaDays: number | null;
  etaDate: string | null;
  verified: boolean;
  message?: string;
}

export async function checkServiceability(
  pincode: string,
  cod: boolean,
  weightKg = 0.2
): Promise<ServiceabilityResult> {
  const pickup = process.env.SHIPROCKET_PICKUP_PINCODE?.trim();
  if (!pickup || !getCredentials()) {
    return {
      serviceable: true,
      codAvailable: true,
      etaDays: null,
      etaDate: null,
      verified: false,
      message: 'Could not verify courier serviceability right now.',
    };
  }

  try {
    const w = Math.max(0.1, Number(weightKg) || 0.2);
    const qs = new URLSearchParams({
      pickup_postcode: pickup,
      delivery_postcode: pincode,
      cod: cod ? '1' : '0',
      weight: w.toFixed(2),
    });
    const res = await srFetch(`/courier/serviceability/?${qs.toString()}`);
    if (!res.ok) {
      return {
        serviceable: true,
        codAvailable: true,
        etaDays: null,
        etaDate: null,
        verified: false,
        message: 'Could not verify courier serviceability right now.',
      };
    }

    const data = (await res.json()) as {
      status?: number;
      data?: {
        available_courier_companies?: Array<{
          estimated_delivery_days?: string | number;
          etd?: string;
          cod?: number;
        }>;
      };
    };

    const companies = data?.data?.available_courier_companies ?? [];
    if (companies.length === 0) {
      return {
        serviceable: false,
        codAvailable: false,
        etaDays: null,
        etaDate: null,
        verified: true,
        message: 'Delivery is not available for this pincode.',
      };
    }

    const sorted = [...companies].sort(
      (a, b) => Number(a.estimated_delivery_days ?? 99) - Number(b.estimated_delivery_days ?? 99)
    );
    const fastest = sorted[0];
    const etaDays = fastest?.estimated_delivery_days ? Number(fastest.estimated_delivery_days) : null;
    const etaDate = fastest?.etd || null;
    const codAvailable = companies.some((c) => Number(c.cod ?? 0) === 1);

    return {
      serviceable: true,
      codAvailable,
      etaDays: Number.isFinite(etaDays) ? etaDays : null,
      etaDate,
      verified: true,
    };
  } catch {
    return {
      serviceable: true,
      codAvailable: true,
      etaDays: null,
      etaDate: null,
      verified: false,
      message: 'Could not verify courier serviceability right now.',
    };
  }
}

export interface OrderForShiprocket {
  id: string;
  order_no: string;
  created_at: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  ship_address: string;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  payment_method: 'razorpay' | 'cod' | 'wallet';
  total: number;
  payable: number;
}

export interface OrderItemForShiprocket {
  name: string;
  sku: string | null;
  qty: number;
  unit_price: number;
  weight_grams?: number;
}

export async function createShiprocketShipment(
  order: OrderForShiprocket,
  items: OrderItemForShiprocket[]
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    const creds = getCredentials();
    if (!creds) {
      throw new Error('Shiprocket credentials are not configured');
    }

    const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION?.trim() || 'Primary';
    const nameParts = order.customer_name.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || '.';

    const d = new Date(order.created_at || Date.now());
    const pad = (n: number) => String(n).padStart(2, '0');
    const orderDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

    const totalWeightGrams = items.reduce((s, it) => s + (it.weight_grams || 100) * it.qty, 0);
    const weightKg = Math.max(0.1, Number((totalWeightGrams / 1000).toFixed(2)));
    const isCod = order.payment_method === 'cod';
    const subTotal = isCod ? order.payable : order.total;

    const createPayload = {
      order_id: order.order_no,
      order_date: orderDate,
      pickup_location: pickupLocation,
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: order.ship_address,
      billing_city: order.ship_city,
      billing_pincode: order.ship_pincode,
      billing_state: order.ship_state,
      billing_country: 'India',
      billing_email: order.customer_email || 'orders@vaishn.in',
      billing_phone: order.customer_phone.replace(/\D/g, '').slice(-10),
      shipping_is_billing: true,
      order_items: items.map((it, idx) => ({
        name: it.name,
        sku: it.sku || `VSH-${idx + 1}`,
        units: it.qty,
        selling_price: it.unit_price,
      })),
      payment_method: isCod ? 'COD' : 'Prepaid',
      sub_total: subTotal,
      length: 15,
      breadth: 10,
      height: 5,
      weight: weightKg,
    };

    const createRes = await srFetch('/orders/create/adhoc', {
      method: 'POST',
      body: JSON.stringify(createPayload),
    });
    const createJson = (await createRes.json()) as {
      order_id?: number | string;
      shipment_id?: number | string;
      message?: string;
    };

    if (!createRes.ok || !createJson?.order_id || !createJson?.shipment_id) {
      throw new Error(createJson?.message || `Shiprocket order creation failed (${createRes.status})`);
    }

    const srOrderId = String(createJson.order_id);
    const srShipmentId = String(createJson.shipment_id);

    await supabase
      .from('orders')
      .update({
        shiprocket_order_id: srOrderId,
        shiprocket_shipment_id: srShipmentId,
        shiprocket_error: null,
        status: 'processing',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    // Assign AWB
    let awb: string | null = null;
    let courier: string | null = null;
    try {
      const awbRes = await srFetch('/courier/assign/awb', {
        method: 'POST',
        body: JSON.stringify({ shipment_id: Number(srShipmentId) || srShipmentId }),
      });
      const awbJson = (await awbRes.json()) as {
        awb_assign_status?: number;
        response?: { data?: { awb_code?: string; courier_name?: string } };
        message?: string;
      };
      awb = awbJson?.response?.data?.awb_code || null;
      courier = awbJson?.response?.data?.courier_name || null;

      if (awb || courier) {
        await supabase
          .from('orders')
          .update({
            awb,
            courier,
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id);
      }
    } catch (awbErr) {
      console.error('[Shiprocket AWB]', awbErr);
    }

    // Optional Auto Pickup
    if (process.env.SHIPROCKET_AUTO_PICKUP === 'true') {
      try {
        await srFetch('/courier/generate/pickup', {
          method: 'POST',
          body: JSON.stringify({ shipment_id: [Number(srShipmentId) || srShipmentId] }),
        });
      } catch (pickupErr) {
        console.error('[Shiprocket Pickup]', pickupErr);
      }
    }

    await supabase.from('order_events').insert({
      order_id: order.id,
      status: 'processing',
      note: awb ? `Shiprocket shipment created (AWB: ${awb}, ${courier ?? 'Courier'})` : `Shiprocket shipment created (#${srShipmentId})`,
    });

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Shiprocket shipment creation failed';
    await supabase
      .from('orders')
      .update({
        shiprocket_error: msg,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);
    return { ok: false, error: msg };
  }
}

export interface TrackingStep {
  title: string;
  time: string;
  done: boolean;
  current?: boolean;
}

export interface LiveTrackingInfo {
  status: string;
  eta: string | null;
  courier: string | null;
  steps: TrackingStep[];
}

export async function getTracking(awb: string): Promise<LiveTrackingInfo | null> {
  if (!awb || !getCredentials()) return null;
  try {
    const res = await srFetch(`/courier/track/awb/${encodeURIComponent(awb)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      tracking_data?: {
        etd?: string;
        shipment_track?: Array<{
          current_status?: string;
          courier_name?: string;
          edd?: string;
        }>;
        shipment_track_activities?: Array<{
          date?: string;
          activity?: string;
          location?: string;
        }>;
      };
    };

    const td = data?.tracking_data;
    if (!td) return null;
    const track = td.shipment_track?.[0];
    const activities = td.shipment_track_activities ?? [];

    const steps: TrackingStep[] = activities.map((act, idx) => ({
      title: act.location ? `${act.activity || 'Update'} (${act.location})` : act.activity || 'Shipment update',
      time: act.date || '',
      done: true,
      current: idx === 0,
    }));

    return {
      status: track?.current_status || 'In Transit',
      eta: td.etd || track?.edd || null,
      courier: track?.courier_name || null,
      steps,
    };
  } catch {
    return null;
  }
}
