import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginAccount, isLoginResponseAdmin } from '../api/auth';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const trimmed = email.trim();
      const payload = await loginAccount({ email: trimmed, password });
      const dest = isLoginResponseAdmin(payload, trimmed) ? '/admin' : '/';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.topStrip} aria-hidden />
        <div className={styles.head}>
          <div className={styles.eyebrow}>// Members</div>
          <h1 className={styles.title}>Log in</h1>
          <Link to="/" className={styles.back} data-hover>
            ✕ Close
          </Link>
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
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
            <span className={styles.label}>Password</span>
            <input
              className={styles.input}
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <button type="submit" className={styles.submit} disabled={loading} data-hover>
            {loading ? 'SIGNING IN…' : 'SIGN IN'}
          </button>
          <div className={styles.footer}>
            <Link to="/register" className={styles.link} data-hover>
              Create account
            </Link>
            <Link to="/" className={styles.link} data-hover>
              ← Back to shop
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
