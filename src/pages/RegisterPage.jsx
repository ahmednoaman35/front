import { Link } from 'react-router-dom';
import RegisterForm from '../components/RegisterForm';
import styles from './RegisterPage.module.css';

export default function RegisterPage() {
  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.topStrip} aria-hidden />
        <div className={styles.head}>
          <div className={styles.eyebrow}>// New account</div>
          <h1 className={styles.title}>Create account</h1>
          <Link to="/" className={styles.back} data-hover>
            ✕ Close
          </Link>
        </div>
        <RegisterForm />
      </div>
    </main>
  );
}
