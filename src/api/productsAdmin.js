import { apiUrl } from './client';
import { getStoredToken } from './auth';

function authHeaders(json = true) {
  const token = getStoredToken();
  if (!token) {
    throw new Error('Sign in to manage products.');
  }
  const h = { Authorization: `Bearer ${token}` };
  if (json) {
    h['Content-Type'] = 'application/json';
    h.Accept = 'application/json';
  }
  return h;
}

async function readResponse(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON */
    }
  }
  if (!res.ok) {
    const firstError =
      data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).flat()[0]
        : null;
    const msg =
      firstError ||
      (data && (data.message || data.detail || data.title)) ||
      (res.status === 403 ? 'Admin access is required.' : null) ||
      `Request failed (${res.status})`;
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return data;
}

/**
 * Body for POST/PUT /api/Products — matches backend DTO:
 * name, description, price, oldPrice, stock, badge, isFeatured, categoryId, sizes[{ size, stock }]
 * stock: null means "leave it as it is", so an edit cannot undo sales made meanwhile.
 */
export function buildProductBody(fields) {
  const toStock = (v) => (v == null ? null : Number(v) || 0);
  const sizes = fields.sizes.map((s) => ({ size: s.size, stock: toStock(s.stock) }));

  const price = Number(fields.price);
  const oldP =
    fields.oldPrice === '' || fields.oldPrice == null ? 0 : Number(fields.oldPrice);
  const categoryId = Number(fields.categoryId);

  const name = String(fields.name || '').trim();
  if (!name) throw new Error('Name is required.');
  if (Number.isNaN(categoryId)) {
    throw new Error('Category ID must be a valid number.');
  }

  const badgeTrim = String(fields.badge ?? '').trim();

  return {
    name,
    description: String(fields.description ?? '').trim(),
    price: Number.isNaN(price) ? 0 : price,
    oldPrice: Number.isNaN(oldP) ? 0 : oldP,
    stock: toStock(fields.stock),
    badge: badgeTrim,
    isFeatured: Boolean(fields.isFeatured),
    categoryId,
    sizes,
  };
}

export async function createProduct(fields) {
  const res = await fetch(apiUrl('/api/Products'), {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify(buildProductBody(fields)),
  });
  return readResponse(res);
}

export async function updateProduct(id, fields) {
  const res = await fetch(apiUrl(`/api/Products/${encodeURIComponent(id)}`), {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify(buildProductBody(fields)),
  });
  return readResponse(res);
}

export async function deleteProduct(id) {
  const res = await fetch(apiUrl(`/api/Products/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: authHeaders(true),
  });
  return readResponse(res);
}

/**
 * POST /api/Products/{id}/image — multipart. Tries field name "file" (IFormFile); change if Swagger uses another name.
 */
export async function uploadProductImage(id, file) {
  if (!file) throw new Error('Choose an image file.');
  const fd = new FormData();
  fd.append('file', file);

  const token = getStoredToken();
  if (!token) throw new Error('Sign in to upload images.');

  const res = await fetch(apiUrl(`/api/Products/${encodeURIComponent(id)}/image`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  return readResponse(res);
}

export async function fetchProductById(id) {
  const token = getStoredToken();
  if (!token) throw new Error('Sign in to load product.');
  const res = await fetch(apiUrl(`/api/Products/${encodeURIComponent(id)}`), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  return readResponse(res);
}
