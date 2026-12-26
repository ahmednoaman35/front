import { apiUrl, resolvePublicUrl, isLikelyImageUrl } from './client';
import { getStoredToken } from './auth';

const BADGE_TYPES = new Set(['new', 'hot', 'limited']);

function parseSizes(raw) {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j) ? j : [];
    } catch {
      return raw
        .split(/[,|]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

/** Maps API / EF models (Pascal or camelCase) to the shape ProductCard expects. */
export function normalizeProduct(p) {
  if (!p || typeof p !== 'object') return null;

  const id =
    p.id ??
    p.Id ??
    p.productId ??
    p.ProductId ??
    p.key ??
    p.Key ??
    p.sku ??
    p.Sku;
  const name = String(p.name ?? p.Name ?? '').trim() || 'Untitled';

  const catObj = p.category ?? p.Category;
  const categoryFromNested =
    catObj && typeof catObj === 'object'
      ? String(catObj.name ?? catObj.Name ?? '').trim()
      : '';
  const categoryIdRaw = p.categoryId ?? p.CategoryId ?? catObj?.id ?? catObj?.Id;
  const category =
    categoryFromNested ||
    String(p.categoryName ?? p.CategoryName ?? p.category ?? p.Category ?? '').trim() ||
    (categoryIdRaw != null && categoryIdRaw !== ''
      ? `Category #${categoryIdRaw}`
      : 'Uncategorized');

  const priceRaw = p.price ?? p.Price;
  const price =
    priceRaw == null || priceRaw === '' ? 0 : Number(priceRaw);
  const op = p.oldPrice ?? p.OldPrice;
  let oldPrice = op != null && op !== '' ? Number(op) : null;
  if (oldPrice === 0) oldPrice = null;

  let badge = p.badge ?? p.Badge ?? null;
  if (badge != null) badge = String(badge);
  let badgeType = (p.badgeType ?? p.BadgeType ?? '').toString().toLowerCase();
  if (!BADGE_TYPES.has(badgeType)) badgeType = badge ? 'new' : null;

  let sizes = parseSizes(p.sizes ?? p.Sizes);
  // API sends { size, stock }; the product card expects { label, out }
  sizes = sizes.map((s) =>
    s && typeof s === 'object' && 'size' in s
      ? { label: s.size, stock: s.stock, out: s.stock <= 0 }
      : s
  );

  const featured = Boolean(
    p.isFeatured ?? p.IsFeatured ?? p.featured ?? p.Featured
  );

  const description = String(p.description ?? p.Description ?? '').trim();
  const stock = Number(p.stock ?? p.Stock);
  const categoryId =
    categoryIdRaw != null && categoryIdRaw !== '' ? Number(categoryIdRaw) : null;

  const accentColor =
    p.accentColor ??
    p.AccentColor ??
    (featured ? 'rgba(200,240,0,0.07)' : undefined);

  if (id === undefined || id === null) return null;

  return {
    id,
    name,
    category,
    price: Number.isNaN(price) ? 0 : price,
    oldPrice: oldPrice != null && !Number.isNaN(oldPrice) ? oldPrice : null,
    badge,
    badgeType,
    sizes,
    featured,
    description,
    stock: Number.isNaN(stock) ? 0 : stock,
    ...(categoryId != null && !Number.isNaN(categoryId) ? { categoryId } : {}),
    ...(accentColor ? { accentColor } : {}),
    ...(() => {
      const raw = p.image ?? p.ImageUrl ?? p.imageUrl ?? null;
      if (raw == null || raw === '') return { image: null };
      if (!isLikelyImageUrl(raw)) return { image: null };
      return { image: resolvePublicUrl(raw) };
    })(),
  };
}

function parseListBody(body) {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return null;

  const direct = [
    'products',
    'Products',
    'items',
    'Items',
    'data',
    'Data',
    'results',
    'value',
    '$values',
  ];
  for (const k of direct) {
    const v = body[k];
    if (Array.isArray(v)) return v;
  }

  const inner = body.data ?? body.Data ?? body.result ?? body.Result;
  if (inner && typeof inner === 'object') {
    for (const k of ['items', 'Items', 'products', 'Products', 'data', 'Data', 'value']) {
      const v = inner[k];
      if (Array.isArray(v)) return v;
    }
  }

  return null;
}

/**
 * GET /api/Products (Swagger). Override URL with REACT_APP_PRODUCTS_ENDPOINT if set.
 * @param {object} [options]
 * @param {boolean} [options.withAuth=true] — set false for public shop (some APIs return empty when Bearer is sent).
 */
export async function fetchAllProducts(signal, options = {}) {
  const { withAuth = true } = options;

  const endpoint =
    process.env.REACT_APP_PRODUCTS_ENDPOINT || apiUrl('/api/Products');

  const headers = { Accept: 'application/json' };
  const token = getStoredToken();
  if (withAuth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(endpoint, { signal, headers });
  if (!res.ok) {
    throw new Error(`Products request failed: ${res.status}`);
  }

  const body = await res.json();
  const list = parseListBody(body);
  if (!list) {
    throw new Error('Unexpected products JSON shape');
  }

  return list.map(normalizeProduct).filter(Boolean);
}
