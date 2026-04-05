import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { clearStoredToken } from '../api/auth';
import { useSessionUser } from '../hooks/useSessionUser';
import styles from './Navbar.module.css';

export default function Navbar({ bagCount, onOpenBag }) {
  const navigate = useNavigate();
  const sessionUser = useSessionUser();
  const [scrolled, setScrolled] = useState(false);

  const handleSignOut = () => {
    clearStoredToken();
    navigate('/', { replace: true });
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
      <Link to="/" className={styles.logo}>
        BLVCK<span>.</span>DISTRICT
      </Link>
      <div className={styles.right}>
        <Link to={{ pathname: '/', hash: 'shop' }} className={styles.link}>
          Drops
        </Link>
        <a href="#lookbook" className={styles.link}>
          Lookbook
        </a>
        <a href="#about" className={styles.link}>
          About
        </a>
        <div className={styles.auth} aria-label="Account">
          {sessionUser ? (
            <>
              <Link to="/account" className={styles.userLink} data-hover title={sessionUser.email || undefined}>
                {sessionUser.displayName}
              </Link>
              <button type="button" className={styles.signOutBtn} onClick={handleSignOut} data-hover>
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `${styles.authBadge}${isActive ? ` ${styles.authActive}` : ''}`
                }
                data-hover
              >
                Log in
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  `${styles.authBadge} ${styles.authBadgeAccent}${isActive ? ` ${styles.authRegisterActive}` : ''}`
                }
                data-hover
              >
                Register
              </NavLink>
            </>
          )}
        </div>
        <button type="button" className={styles.bag} data-hover onClick={onOpenBag}>
          Bag ({bagCount})
        </button>
      </div>
    </nav>
  );
}
