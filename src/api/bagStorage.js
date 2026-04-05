import { getBagScopeKey } from './auth';

const PREFIX = 'blvck_bag_v1:';

export function loadBagForCurrentScope() {
  try {
    const key = getBagScopeKey();
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Persists the in-memory bag for whoever is currently signed in (or guest). */
export function saveBagForCurrentScope(items) {
  try {
    const key = getBagScopeKey();
    localStorage.setItem(PREFIX + key, JSON.stringify(items));
  } catch {
    /* ignore quota / private mode */
  }
}
