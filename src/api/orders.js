import { apiUrl } from './client';
import { getStoredToken } from './auth';

function formatDate(v) {
  if (v == null || v === '') return '—';
  try {
    const d = v instanceof Date ? v : new Date(v);
    if (Number.isNaN(d.getTime())) return String(v);
    return d.toLocaleString();
  } catch {
    return String(v);
  }
}

/** Normalizes common .NET / REST order DTOs for the admin table. */
export function normalizeOrder(o) {
  if (!o || typeof o !== 'object') return null;

  const id = o.id ?? o.Id ?? o.orderId ?? o.OrderId;
  if (id === undefined || id === null) return null;

  const customer =
    o.customerName ??
    o.CustomerName ??
    o.userName ??
    o.UserName ??
    o.email ??
    o.Email ??
    o.customerEmail ??
    o.CustomerEmail ??
    o.phone ??
    o.Phone ??
    '—';

  const rawTotal =
    o.total ??
    o.Total ??
    o.totalAmount ??
    o.TotalAmount ??
    o.grandTotal ??
    o.GrandTotal ??
    o.amount ??
    o.Amount;
  const total =
    rawTotal != null && rawTotal !== '' ? Number(rawTotal) : null;

  const status = String(o.status ?? o.Status ?? o.orderStatus ?? o.OrderStatus ?? '—');

  const created =
    o.createdAt ??
    o.CreatedAt ??
    o.createdDate ??
    o.CreatedDate ??
    o.orderDate ??
    o.OrderDate ??
    '';

  return {
    id,
    customer: String(customer),
    total: total != null && !Number.isNaN(total) ? total : null,
    status,
    created: formatDate(created),
    email: o.customerEmail ?? '',
    phone: o.phone ?? '',
    address: o.address ?? '',
    notes: o.notes ?? '',
    items: Array.isArray(o.items) ? o.items : [],
  };
}

function parseListBody(body) {
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.orders)) return body.orders;
  if (body && Array.isArray(body.Orders)) return body.Orders;
  if (body && Array.isArray(body.data)) return body.data;
  if (body && Array.isArray(body.Data)) return body.Data;
  if (body && Array.isArray(body.results)) return body.results;
  if (body && Array.isArray(body.value)) return body.value;
  return null;
}

async function readOrdersErrorMessage(res) {
  const text = await res.text();
  if (!text) return `Orders request failed (${res.status})`;
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object') {
      const msg = data.message ?? data.title ?? data.detail;
      if (typeof msg === 'string' && msg.trim()) return msg;
    }
  } catch {
    /* plain text */
  }
  return text.length > 200 ? `Orders request failed (${res.status})` : text;
}

/**
 * GET current user's orders (Bearer). Matches BlvckDistrict API: GET /api/Orders.
 * Override with REACT_APP_MY_ORDERS_ENDPOINT if needed.
 */
export async function fetchMyOrders(signal) {
  const endpoint =
    process.env.REACT_APP_MY_ORDERS_ENDPOINT || apiUrl('/api/Orders');

  const token = getStoredToken();
  if (!token) {
    throw new Error('Sign in to see your orders.');
  }

  const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` };

  const res = await fetch(endpoint, { signal, headers });
  if (res.status === 401) {
    const detail = await readOrdersErrorMessage(res);
    const fallback =
      'Not authorized (401). Sign out, sign in again, then open My orders. If it persists, the API may be rejecting the token (issuer/audience/secret).';
    const generic = detail === 'Orders request failed (401)' || !String(detail).trim();
    throw new Error(generic ? fallback : detail);
  }
  if (res.status === 404 || res.status === 403) {
    return [];
  }
  if (!res.ok) {
    const msg = await readOrdersErrorMessage(res);
    throw new Error(msg);
  }

  const body = await res.json();
  const list = parseListBody(body);
  if (!list) {
    return [];
  }

  return list.map(normalizeOrder).filter(Boolean);
}

/**
 * GET /api/Orders/all (Swagger). Override with REACT_APP_ORDERS_ENDPOINT.
 */
export async function fetchAllOrders(signal) {
  const endpoint =
    process.env.REACT_APP_ORDERS_ENDPOINT || apiUrl('/api/Orders/all');

  const headers = { Accept: 'application/json' };
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(endpoint, { signal, headers });
  if (!res.ok) {
    throw new Error(`Orders request failed: ${res.status}`);
  }

  const body = await res.json();
  const list = parseListBody(body);
  if (!list) {
    throw new Error('Unexpected orders JSON shape');
  }

  return list.map(normalizeOrder).filter(Boolean);
}

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

/** PATCH /api/Orders/{id}/status — admin only; body is a JSON string. */
export async function updateOrderStatus(id, status) {
  const res = await fetch(apiUrl(`/api/Orders/${encodeURIComponent(id)}/status`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getStoredToken()}`,
    },
    body: JSON.stringify(status),
  });
  return readJsonResponse(res);
}

function formatOrderErrorBody(data, status) {
  if (!data || typeof data !== 'object') {
    return `Order failed (${status})`;
  }
  const errs = data.errors;
  if (errs && typeof errs === 'object' && !Array.isArray(errs)) {
    const parts = [];
    for (const [key, val] of Object.entries(errs)) {
      const msgs = Array.isArray(val) ? val : [val];
      for (const m of msgs) {
        if (typeof m === 'string' && m.trim()) parts.push(m.trim());
      }
    }
    if (parts.length) return parts.join(' ');
  }
  const msg = data.detail || data.message || data.title;
  if (typeof msg === 'string' && msg.trim()) return msg.trim();
  return `Order failed (${status})`;
}

async function readJsonResponse(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      /* ignore */
    }
  }
  if (!res.ok) {
    throw new Error(formatOrderErrorBody(data, res.status));
  }
  return data;
}

/**
 * Build lines from bag rows (same product + size merged into quantity).
 * Adjust field names in createCustomerOrder if your DTO differs.
 */
export function bagToOrderItems(bagItems) {
  const map = new Map();
  for (const p of bagItems) {
    const productId = p.id;
    if (productId === undefined || productId === null) continue;
    const size = p.selectedSize ?? null;
    const key = `${productId}::${size ?? ''}`;
    const prev = map.get(key);
    map.set(key, {
      productId,
      quantity: (prev?.quantity ?? 0) + 1,
      ...(size ? { size: String(size) } : {}),
    });
  }
  return [...map.values()];
}

/**
 * POST /api/Orders — BlvckDistrict API CreateOrderDto:
 * { items, address, phone, notes? } (camelCase JSON).
 */
export async function createCustomerOrder(
  bagItems,
  { address, phone, notes } = {}
) {
  const items = bagToOrderItems(bagItems);
  if (!items.length) {
    throw new Error('Your bag has no valid products.');
  }

  const addr = String(address ?? '').trim();
  const ph = String(phone ?? '').trim();
  if (!addr) {
    throw new Error('Delivery address is required.');
  }
  if (!ph) {
    throw new Error('Phone number is required.');
  }

  const body = {
    items,
    address: addr,
    phone: ph,
  };
  const nt = String(notes ?? '').trim();
  if (nt) body.notes = nt;

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl('/api/Orders'), {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  return readJsonResponse(res);
}
