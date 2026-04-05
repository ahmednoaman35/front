import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearStoredToken, getStoredToken } from '../api/auth';
import { fetchMyOrders } from '../api/orders';
import { useSessionUser } from '../hooks/useSessionUser';
import styles from './AccountPage.module.css';

export default function AccountPage() {
  const navigate = useNavigate();
  const user = useSessionUser();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!getStoredToken()) {
      navigate('/login', { replace: true, state: { from: '/account' } });
      return;
    }

    const ac = new AbortController();
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchMyOrders(ac.signal);
        setOrders(list);
      } catch (e) {
        if (e.name === 'AbortError') return;
        setError(e.message || 'Could not load orders.');
        setOrders([]);
      } finally {
        setLoading(false);
      }
    })();

    return () => ac.abort();
  }, [navigate]);

  const handleSignOut = () => {
    clearStoredToken();
    navigate('/', { replace: true });
  };

  const displayName = user?.displayName || 'Member';
  const email = user?.email || '';

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.topStrip} aria-hidden />
        <div className={styles.head}>
          <div className={styles.eyebrow}>// Account</div>
          <h1 className={styles.title}>My account</h1>
          <Link to="/" className={styles.back} data-hover>
            ✕ Close
          </Link>
        </div>

        <div className={styles.body}>
          <div className={styles.profile}>
            <p className={styles.name}>{displayName}</p>
            {email ? <p className={styles.email}>{email}</p> : null}
            <button type="button" className={styles.signOut} onClick={handleSignOut} data-hover>
              Sign out
            </button>
          </div>

          <h2 className={styles.sectionTitle}>My orders</h2>
          {loading && <p className={styles.muted}>Loading…</p>}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {!loading && !error && orders.length === 0 && (
            <p className={styles.muted}>
              No orders yet. Check out while signed in — if your API lists customer orders elsewhere, set{' '}
              <code className={styles.code}>REACT_APP_MY_ORDERS_ENDPOINT</code> in <code className={styles.code}>.env.local</code>.
            </p>
          )}
          {!loading && orders.length > 0 && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={String(o.id)}>
                      <td className={styles.mono}>#{o.id}</td>
                      <td>{o.created}</td>
                      <td>{o.status}</td>
                      <td>
                        {o.total != null ? `${o.total.toFixed(2)}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
