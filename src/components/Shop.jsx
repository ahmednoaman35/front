import { useState, useEffect, useMemo } from 'react';
import ProductCard from './ProductCard';
import { PRODUCTS, CATEGORIES as STATIC_CATEGORIES } from '../data/products';
import { fetchAllProducts } from '../api/products';
import styles from './Shop.module.css';

const SORT_OPTIONS = [
  'Newest First',
  'Price: Low–High',
  'Price: High–Low',
  'Most Popular',
];

export default function Shop({ onAddToBag }) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [sort, setSort] = useState('Newest First');
  const [products, setProducts] = useState([]);
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(true);

  const categories = useMemo(() => {
    const fromData = [...new Set(products.map((p) => p.category).filter(Boolean))].sort();
    if (fromData.length) return ['All', ...fromData];
    return STATIC_CATEGORIES;
  }, [products]);

  useEffect(() => {
    if (process.env.REACT_APP_SKIP_PRODUCTS_API === 'true') {
      setProducts(PRODUCTS);
      setLoading(false);
      return undefined;
    }

    const ac = new AbortController();
    let cancelled = false;

    (async () => {
      setLoading(true);
      setApiError(null);
      try {
        const useAuth = process.env.REACT_APP_SHOP_PRODUCTS_USE_AUTH === 'true';
        const list = await fetchAllProducts(ac.signal, { withAuth: useAuth });
        if (cancelled) return;
        if (list.length) {
          setProducts(list);
          return;
        }
        setApiError(
          'No products returned from API (empty list or format not recognized).'
        );
        setProducts(PRODUCTS);
      } catch (e) {
        if (e.name === 'AbortError') return;
        if (!cancelled) {
          setApiError(e.message || 'Could not load products');
          setProducts(PRODUCTS);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      ac.abort();
    };
  }, []);

  const filtered = products.filter(
    p => activeFilter === 'All' || p.category === activeFilter
  ).sort((a, b) => {
    if (sort === 'Price: Low–High')  return a.price - b.price;
    if (sort === 'Price: High–Low')  return b.price - a.price;
    return 0;
  });

  const featured = filtered.find(p => p.featured);
  const rest      = filtered.filter(p => !p.featured);

  return (
    <section className={styles.shop} id="shop">
      {/* Header */}
      <div className={styles.header}>
        <div>
          <div className={styles.eyebrow}>// Drop 012 — SS'25</div>
          <h1 className={styles.title}>The Shop</h1>
        </div>
        <div className={styles.count}>
          {loading ? 'Loading catalog…' : `${filtered.length} pieces available`}
          {apiError && (
            <span className={styles.apiNote} role="status">
              {apiError} — showing fallback catalog
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filterRow}>
        <span className={styles.filterLabel}>Filter:</span>
        {categories.map(cat => (
          <button
            key={cat}
            className={`${styles.ftag} ${activeFilter === cat ? styles.ftagOn : ''}`}
            onClick={() => setActiveFilter(cat)}
            data-hover
          >
            {cat}
          </button>
        ))}
        <div className={styles.sortWrap}>
          <span className={styles.sortLabel}>Sort:</span>
          <select
            className={styles.sortSelect}
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className={styles.grid}>
        {loading ? (
          <p className={styles.loadingHint}>Loading products…</p>
        ) : (
          <>
            {featured && (
              <ProductCard product={featured} onAddToBag={onAddToBag} featured />
            )}
            {rest.map((p) => (
              <ProductCard key={p.id} product={p} onAddToBag={onAddToBag} />
            ))}
          </>
        )}
      </div>

      {/* Load More */}
      <div className={styles.loadWrap}>
        <button className={styles.loadMore} data-hover>
          <span>Load More Pieces</span>
        </button>
      </div>

      {/* Info Strip */}
      <div className={styles.strip}>
        {[
          { icon: '📦', title: 'Free Shipping', sub: 'Orders over EGP 800 — Cairo & Alex' },
          { icon: '🔒', title: 'Secure Checkout', sub: 'Visa / Cash on Delivery' },
          { icon: '♻️', title: 'Limited Runs', sub: 'Each piece made in small batches' },
          { icon: '🇪🇬', title: 'Made in Cairo', sub: '100% locally cut & sewn' },
        ].map(item => (
          <div key={item.title} className={styles.stripItem}>
            <span className={styles.stripIcon}>{item.icon}</span>
            <div>
              <div className={styles.stripTitle}>{item.title}</div>
              <div className={styles.stripSub}>{item.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
