const API_BASE = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');

/** Base URL for API calls, e.g. http://localhost:5000 (no trailing slash). If empty, uses same origin + CRA proxy. */
export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${p}` : p;
}

/**
 * Turns API paths like /uploads/products/x.jpg into a full URL when REACT_APP_API_URL is set;
 * otherwise keeps a root-relative path for the CRA dev proxy.
 */
export function resolvePublicUrl(path) {
  if (path == null || path === '') return null;
  const s = String(path).trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('blob:')) return s;
  const norm = s.startsWith('/') ? s : `/${s}`;
  return API_BASE ? `${API_BASE}${norm}` : norm;
}

/** Rejects random text saved as “image” (e.g. product name) so we show the placeholder art. */
export function isLikelyImageUrl(path) {
  if (path == null || path === '') return false;
  const s = String(path).trim();
  if (!s) return false;
  if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('blob:')) return true;
  if (s.startsWith('/')) return true;
  return /\.(jpe?g|png|gif|webp|svg|avif|bmp)(\?.*)?$/i.test(s);
}
