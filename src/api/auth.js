import { apiUrl } from './client';

const STORAGE_KEY = 'blvck_auth_token';
const USER_PROFILE_KEY = 'blvck_user_profile';

function readErrorMessage(data, status) {
  if (status === 404) {
    return 'Not found (404). Match package.json "proxy" to your API port, or set REACT_APP_API_URL in .env.local — then restart npm start.';
  }
  if (!data || typeof data !== 'object') {
    return `Request failed (${status})`;
  }
  if (typeof data.message === 'string' && data.message) return data.message;
  if (typeof data.detail === 'string' && data.detail) return data.detail;
  if (data.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors).flat?.()?.[0];
    if (typeof first === 'string') return first;
  }
  if (typeof data.title === 'string' && data.title) return data.title;
  return `Request failed (${status})`;
}

/** POST /api/Auth/register — matches Swagger: name, email, password, phone */
export async function registerAccount({ name, email, password, phone }) {
  const res = await fetch(apiUrl('/api/Auth/register'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ name, email, password, phone }),
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON error body */
    }
  }

  if (!res.ok) {
    throw new Error(readErrorMessage(data, res.status));
  }

  localStorage.removeItem(STORAGE_KEY);
  storeTokenFromPayload(data);
  persistSessionUser(data, email.trim());
  return data;
}

function notifyAuthChange() {
  window.dispatchEvent(new Event('blvck-auth-change'));
}

/** Strip accidental "Bearer " prefix so Authorization header is not doubled. */
export function normalizeAuthToken(raw) {
  if (raw == null || typeof raw !== 'string') return null;
  const s = raw.replace(/^\s*Bearer\s+/i, '').trim();
  return s.length > 0 ? s : null;
}

function storeTokenFromPayload(data) {
  if (!data || typeof data !== 'object') return;
  const candidates = [
    data.token,
    data.Token,
    data.accessToken,
    data.AccessToken,
    data.access_token,
    data.jwt,
    data.Jwt,
    data.data?.token,
    data.data?.Token,
    data.data?.accessToken,
    data.data?.AccessToken,
  ];
  const raw = candidates.find((x) => typeof x === 'string' && x.length > 0);
  const t = normalizeAuthToken(raw);
  if (t) localStorage.setItem(STORAGE_KEY, t);
}

export function getStoredToken() {
  return normalizeAuthToken(localStorage.getItem(STORAGE_KEY));
}

export function clearStoredToken() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(USER_PROFILE_KEY);
  notifyAuthChange();
}

/** Saved after login — display name + email for the navbar / account page. */
export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    if (!u || typeof u !== 'object') return null;
    return {
      displayName: String(u.displayName || u.email || 'Member').trim(),
      email: String(u.email || '').trim(),
    };
  } catch {
    return null;
  }
}

function pickUserFromLoginPayload(data, emailFallback) {
  if (!data || typeof data !== 'object') return null;
  const user = data.user ?? data.User ?? data.userDto ?? data.UserDto;
  if (user && typeof user === 'object') {
    const name =
      user.name ??
      user.Name ??
      user.userName ??
      user.UserName ??
      user.fullName ??
      user.FullName;
    const email = user.email ?? user.Email ?? emailFallback;
    if (name || email) {
      return {
        displayName: String(name || email || 'Member').trim(),
        email: String(email || emailFallback || '').trim(),
      };
    }
  }
  const name = data.name ?? data.Name ?? data.userName ?? data.UserName;
  const email = data.email ?? data.Email ?? emailFallback;
  if (name || email) {
    return {
      displayName: String(name || email || 'Member').trim(),
      email: String(email || emailFallback || '').trim(),
    };
  }
  return null;
}

function pickUserFromJwtClaims(token) {
  const p = jwtPayload(token);
  if (!p) return null;
  const emailClaim =
    p.email ??
    p.unique_name ??
    p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
    p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn'] ??
    '';
  const given = p.given_name || '';
  const family = p.family_name || '';
  const displayName =
    (typeof p.name === 'string' && p.name.trim()) ||
    (given || family ? `${given} ${family}`.trim() : '') ||
    (emailClaim ? String(emailClaim).split('@')[0] : '') ||
    'Member';
  if (!emailClaim && !displayName) return null;
  return {
    displayName: displayName || 'Member',
    email: String(emailClaim || '').trim(),
  };
}

/** Call after successful login with API JSON + email used on the form. */
export function persistSessionUser(loginPayload, emailUsedOnForm = '') {
  let profile = pickUserFromLoginPayload(loginPayload, emailUsedOnForm);
  if (!profile) {
    const t = getStoredToken();
    profile = t ? pickUserFromJwtClaims(t) : null;
  }
  if (!profile && emailUsedOnForm) {
    profile = {
      displayName: emailUsedOnForm.split('@')[0] || 'Member',
      email: emailUsedOnForm.trim(),
    };
  }
  if (profile) {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  }
  notifyAuthChange();
}

function adminEmailsFromEnv() {
  const raw = process.env.REACT_APP_ADMIN_EMAILS;
  if (!raw) return [];
  return raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

function jwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    let b = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b.length % 4;
    if (pad) b += '='.repeat(4 - pad);
    const json = JSON.parse(atob(b));
    return json && typeof json === 'object' ? json : null;
  } catch {
    return null;
  }
}

function roleStringsLookAdmin(values) {
  const list = Array.isArray(values) ? values : [values];
  return list.some((v) => typeof v === 'string' && /admin/i.test(v));
}

function payloadIndicatesAdmin(data) {
  if (!data || typeof data !== 'object') return false;
  if (data.isAdmin === true || data.IsAdmin === true) return true;

  const single =
    data.role ??
    data.Role ??
    data.userRole ??
    data.user?.role ??
    data.User?.role;
  if (typeof single === 'string' && /admin/i.test(single)) return true;

  const multi = data.roles ?? data.Roles ?? data.user?.roles ?? data.User?.roles;
  if (multi != null && roleStringsLookAdmin(multi)) return true;

  const userObj = data.user ?? data.User ?? data.userDto ?? data.UserDto;
  if (userObj && typeof userObj === 'object') {
    if (userObj.isAdmin === true || userObj.IsAdmin === true) return true;
    const ur = userObj.role ?? userObj.Role ?? userObj.roles ?? userObj.Roles;
    if (typeof ur === 'string' && /admin/i.test(ur)) return true;
    if (Array.isArray(ur) && roleStringsLookAdmin(ur)) return true;
  }

  return false;
}

/**
 * Used to persist the shopping bag per account in localStorage.
 * Guest → one bucket; each signed-in user → own bucket (email, else JWT sub).
 */
export function getBagScopeKey() {
  const token = getStoredToken();
  if (!token) return '__guest__';
  const email = getStoredUser()?.email?.trim().toLowerCase();
  if (email) return `email:${email}`;
  const p = jwtPayload(token);
  const sub = p?.sub ?? p?.nameid;
  if (sub != null && String(sub)) return `sub:${String(sub)}`;
  return '__signed_in__';
}

function tokenPayloadIndicatesAdmin(token) {
  const p = jwtPayload(token);
  if (!p) return false;
  const claim =
    p.role ??
    p.roles ??
    p['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
  if (Array.isArray(claim)) return roleStringsLookAdmin(claim);
  if (typeof claim === 'string') return /admin/i.test(claim);
  return false;
}

/** Hides the admin screen from customers. The API enforces the role itself. */
export function isStoredUserAdmin() {
  return tokenPayloadIndicatesAdmin(getStoredToken());
}

/**
 * After login: admin if API body says so, JWT claims include Admin, or email is in REACT_APP_ADMIN_EMAILS.
 */
export function isLoginResponseAdmin(loginPayload, emailTrimmed) {
  if (emailTrimmed && adminEmailsFromEnv().includes(emailTrimmed.toLowerCase())) {
    return true;
  }
  if (payloadIndicatesAdmin(loginPayload)) return true;
  const t = getStoredToken();
  if (t && tokenPayloadIndicatesAdmin(t)) return true;
  return false;
}

/** POST /api/Auth/login — body: email + password (adjust if Swagger differs). */
export async function loginAccount({ email, password }) {
  const res = await fetch(apiUrl('/api/Auth/login'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON */
    }
  }

  if (!res.ok) {
    throw new Error(readErrorMessage(data, res.status));
  }

  localStorage.removeItem(STORAGE_KEY);
  storeTokenFromPayload(data);
  persistSessionUser(data, email);
  if (!getStoredToken()) {
    throw new Error(
      'Login worked but no token was saved. The API must return token, Token, accessToken, or AccessToken in the JSON body.'
    );
  }
  return data;
}
