import styles from './Ticker.module.css';

const ITEMS = [
  'SS \'25 Drop Now Live',
  'Free Shipping EGP 800+',
  'Limited Units Only',
  'Cairo-Made Streetwear',
];

export default function Ticker() {
  const doubled = [...ITEMS, ...ITEMS, ...ITEMS];
  return (
    <div className={styles.wrap}>
      <div className={styles.track}>
        {doubled.map((item, i) => (
          <span key={i} className={styles.item}>{item}</span>
        ))}
      </div>
    </div>
  );
}
