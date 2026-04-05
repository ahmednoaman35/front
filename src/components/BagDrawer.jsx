import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getStoredToken } from '../api/auth';
import { createCustomerOrder } from '../api/orders';
import styles from './BagDrawer.module.css';

export default function BagDrawer({ items, onClose, onRemove, onOrderPlaced }) {
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const total = items.reduce((sum, item) => sum + item.price, 0);
  const [signedIn, setSignedIn] = useState(() => Boolean(getStoredToken()));
  useEffect(() => {
    const sync = () => setSignedIn(Boolean(getStoredToken()));
    sync();
    window.addEventListener('blvck-auth-change', sync);
    return () => window.removeEventListener('blvck-auth-change', sync);
  }, []);

  const handleCheckout = async () => {
    setError(null);
    if (!signedIn) {
      setError('Sign in to place an order.');
      return;
    }
    setSubmitting(true);
    try {
      await createCustomerOrder(items, {
        address,
        phone,
        notes,
      });
      setDone(true);
      onOrderPlaced?.();
    } catch (e) {
      setError(e.message || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.drawer}>
        <div className={styles.head}>
          <div className={styles.headTitle}>
            Your Bag <span>({items.length})</span>
          </div>
          <button type="button" className={styles.close} onClick={onClose} data-hover>
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {done ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>✓</div>
              <div className={styles.emptyText}>Order placed</div>
              <div className={styles.emptySub}>Thanks — we&apos;ll follow up with shipping details.</div>
              <button type="button" className={styles.checkout} style={{ marginTop: '1.5rem' }} onClick={onClose} data-hover>
                Continue shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>🛍</div>
              <div className={styles.emptyText}>Your bag is empty.</div>
              <div className={styles.emptySub}>Add some pieces to get started.</div>
            </div>
          ) : (
            <ul className={styles.list}>
              {items.map((item, i) => (
                <li key={`${item.id}-${item.selectedSize ?? 'x'}-${i}`} className={styles.item}>
                  <div className={styles.itemThumb}>
                    <span>{item.category[0]}</span>
                  </div>
                  <div className={styles.itemInfo}>
                    <div className={styles.itemName}>{item.name}</div>
                    <div className={styles.itemCat}>
                      {item.category}
                      {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                    </div>
                    <div className={styles.itemPrice}>EGP {item.price.toLocaleString()}</div>
                  </div>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => onRemove(i)}
                    data-hover
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!done && items.length > 0 && (
          <div className={styles.foot}>
            {!signedIn && (
              <div className={styles.signInBanner}>
                <span>Sign in to check out.</span>
                <Link to="/login" className={styles.signInLink} onClick={onClose} data-hover>
                  Log in
                </Link>
              </div>
            )}
            <label className={styles.noteField}>
              <span className={styles.noteLabel}>Delivery address</span>
              <input
                className={styles.textInput}
                type="text"
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Building, street, area, city…"
              />
            </label>
            <label className={styles.noteField}>
              <span className={styles.noteLabel}>Phone</span>
              <input
                className={styles.textInput}
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="For delivery contact"
              />
            </label>
            <label className={styles.noteField}>
              <span className={styles.noteLabel}>Order notes (optional)</span>
              <textarea
                className={styles.noteInput}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Door code, delivery notes…"
              />
            </label>
            {error && <div className={styles.checkoutErr}>{error}</div>}
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalAmt}>EGP {total.toLocaleString()}</span>
            </div>
            <button
              type="button"
              className={styles.checkout}
              onClick={handleCheckout}
              disabled={submitting || !signedIn}
              data-hover
            >
              {submitting ? 'Placing order…' : 'Checkout →'}
            </button>
            <div className={styles.footNote}>Free shipping on orders over EGP 800</div>
          </div>
        )}
      </div>
    </>
  );
}
