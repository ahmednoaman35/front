import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.logo}>BLVCK<span>.</span>DISTRICT</div>
      <div className={styles.links}>
        {['Instagram', 'TikTok', 'Sizing', 'Returns', 'Contact'].map(l => (
          <a key={l} href="#" className={styles.link}>{l}</a>
        ))}
        <Link to="/admin" className={styles.link}>Admin</Link>
      </div>
      <div className={styles.copy}>© 2025 BLVCK DISTRICT</div>
    </footer>
  );
}
