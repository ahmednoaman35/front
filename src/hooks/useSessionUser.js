import { useState, useEffect } from 'react';
import { getStoredUser } from '../api/auth';

export function useSessionUser() {
  const [user, setUser] = useState(() => getStoredUser());

  useEffect(() => {
    const refresh = () => setUser(getStoredUser());
    window.addEventListener('storage', refresh);
    window.addEventListener('blvck-auth-change', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('blvck-auth-change', refresh);
    };
  }, []);

  return user;
}
