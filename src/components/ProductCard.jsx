import { useState, useEffect } from 'react';
import styles from './ProductCard.module.css';

const BADGE_CLASS = {
  new: styles.badgeNew,
  hot: styles.badgeHot,
  limited: styles.badgeLimited,
};

export default function ProductCard({ product, onAddToBag, featured = false }) {
  const [selectedSize, setSelectedSize] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [product.id, product.image]);

  const soldOut =
    product.sizes.length > 0
      ? product.sizes.every((s) => typeof s === 'object' && s.out)
      : product.stock === 0;

  const handleAdd = () => {
    if (soldOut) return;
    if (product.sizes.length > 0 && !selectedSize) return;
    onAddToBag({
      ...product,
      selectedSize: product.sizes.length > 0 ? selectedSize : null,
    });
  };

  return (
    <div className={`${styles.card} ${featured ? styles.featured : ''}`}>
      <div className={styles.thumb}>
        {product.image && !imgFailed ? (
          <img
            className={styles.art}
            src={product.image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <svg
            className={styles.art}
            viewBox="0 0 300 400"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid slice"
          >
            <rect width="300" height="400" fill="#111" />
            <circle cx="150" cy="200" r="120" fill="none" stroke="rgba(200,240,0,0.06)" strokeWidth="40" />
            <circle cx="150" cy="200" r="70"  fill="none" stroke="rgba(200,240,0,0.04)" strokeWidth="20" />
            <text x="150" y="215" textAnchor="middle" fontFamily="sans-serif"
              fontSize="38" fill="rgba(255,255,255,0.03)" fontWeight="900">
              {product.category.toUpperCase()}
            </text>
          </svg>
        )}

        {product.badge && (
          <span className={`${styles.badge} ${BADGE_CLASS[product.badgeType] || ''}`}>
            {product.badge}
          </span>
        )}

        <div className={styles.overlay}>
          <div className={styles.meta}>
            <div className={styles.cat}>{product.category}</div>
            <div className={styles.name}>{product.name}</div>

            {product.sizes.length > 0 && (
              <div className={styles.sizes}>
                {product.sizes.map((s, i) => {
                  const label  = typeof s === 'string' ? s : s.label;
                  const isOut  = typeof s === 'object' && s.out;
                  const active = selectedSize === label;
                  return (
                    <button
                      key={i}
                      className={`${styles.sz} ${isOut ? styles.szOut : ''} ${active ? styles.szActive : ''}`}
                      onClick={() => !isOut && setSelectedSize(label)}
                      disabled={isOut}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.bottom}>
            <div className={styles.priceWrap}>
              {product.oldPrice && (
                <span className={styles.oldPrice}>EGP {product.oldPrice.toLocaleString()}</span>
              )}
              <span className={styles.price}>EGP {product.price.toLocaleString()}</span>
            </div>
            <button className={styles.addBtn} onClick={handleAdd} disabled={soldOut} data-hover>
              {soldOut ? 'Sold out' : 'Add to Bag'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
