import { useEffect, useRef, useState } from 'react';
import styles from './Cursor.module.css';

export default function Cursor() {
  const curRef = useRef(null);
  const ringRef = useRef(null);
  const [big, setBig] = useState(false);
  const pos = useRef({ mx: 0, my: 0, rx: 0, ry: 0 });
  const raf = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      pos.current.mx = e.clientX;
      pos.current.my = e.clientY;
      if (curRef.current) {
        curRef.current.style.left = e.clientX + 'px';
        curRef.current.style.top  = e.clientY + 'px';
      }
    };
    document.addEventListener('mousemove', onMove);

    const animate = () => {
      const p = pos.current;
      p.rx += (p.mx - p.rx) * 0.12;
      p.ry += (p.my - p.ry) * 0.12;
      if (ringRef.current) {
        ringRef.current.style.left = p.rx + 'px';
        ringRef.current.style.top  = p.ry + 'px';
      }
      raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);

    const addBig = () => setBig(true);
    const remBig = () => setBig(false);
    const targets = document.querySelectorAll('button, a, [data-hover]');
    targets.forEach(el => {
      el.addEventListener('mouseenter', addBig);
      el.addEventListener('mouseleave', remBig);
    });

    return () => {
      document.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <>
      <div ref={curRef} className={`${styles.cur} ${big ? styles.big : ''}`} />
      <div ref={ringRef} className={styles.ring} />
    </>
  );
}
