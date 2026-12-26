import { useState } from 'react';
import { Link } from 'react-router-dom';
import { registerAccount, isLoginResponseAdmin } from '../api/auth';
import styles from './RegisterForm.module.css';

export default function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!name.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Name, email, phone, and password are required.');
      return;
    }

    setLoading(true);
    try {
      const payload = await registerAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
      });
      setDone(isLoginResponseAdmin(payload, email.trim()) ? 'admin' : true);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    const toAdmin = done === 'admin';
    return (
      <div className={styles.success}>
        <p className={styles.successText}>
          {toAdmin
            ? 'Account created. You are signed in as an admin.'
            : "You're signed in. Your bag and orders are tied to this account."}
        </p>
        <Link to={toAdmin ? '/admin' : '/'} className={styles.submit} data-hover>
          {toAdmin ? 'OPEN ADMIN' : 'CONTINUE SHOPPING'}
        </Link>
        <div className={styles.pageLinks}>
          {!toAdmin && (
            <Link to="/account" className={styles.pageLink} data-hover>
              My account / orders
            </Link>
          )}
          <Link to="/" className={styles.pageLink} data-hover>
            ← Back to shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span className={styles.label}>Name</span>
        <input
          className={styles.input}
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Email</span>
        <input
          className={styles.input}
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Phone</span>
        <input
          className={styles.input}
          type="tel"
          name="phone"
          autoComplete="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Password</span>
        <input
          className={styles.input}
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Confirm password</span>
        <input
          className={styles.input}
          type="password"
          name="confirm"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </label>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      <button type="submit" className={styles.submit} disabled={loading} data-hover>
        {loading ? 'CREATING…' : 'CREATE ACCOUNT'}
      </button>

      <div className={styles.pageLinks}>
        <span className={`${styles.pageLink} ${styles.muted}`}>
          Already have an account?
        </span>
        <Link to="/login" className={styles.pageLink} data-hover>
          Log in
        </Link>
      </div>
    </form>
  );
}
