import { useState, useEffect } from 'react';
import { createProduct, updateProduct } from '../../api/productsAdmin';
import styles from './ProductFormModal.module.css';

// Same ids as the categories seeded by the API (AppDbContext)
const CATEGORIES = [
  { id: 1, name: 'Tops' },
  { id: 2, name: 'Bottoms' },
  { id: 3, name: 'Outerwear' },
  { id: 4, name: 'Headwear' },
  { id: 5, name: 'Accessories' },
];

function sizesToInput(sizes) {
  if (!sizes?.length) return '';
  return sizes
    .map((s) => (typeof s === 'string' ? s : s?.label))
    .filter(Boolean)
    .join(', ');
}

function parseSizeNames(text) {
  const seen = new Set();
  return text
    .split(/[,|]/)
    .map((s) => s.trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function stockBySize(sizes) {
  const map = {};
  for (const s of sizes || []) {
    if (s?.label) map[s.label.toLowerCase()] = String(s.stock ?? 0);
  }
  return map;
}

export default function ProductFormModal({ open, mode, product, onClose, onSaved }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [badge, setBadge] = useState('');
  const [sizes, setSizes] = useState('');
  const [sizeStock, setSizeStock] = useState({});
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === 'edit' && product) {
      setName(product.name || '');
      setDescription(product.description ?? '');
      setCategoryId(
        product.categoryId != null && !Number.isNaN(product.categoryId)
          ? String(product.categoryId)
          : ''
      );
      setPrice(String(product.price ?? ''));
      setOldPrice(
        product.oldPrice != null && product.oldPrice !== ''
          ? String(product.oldPrice)
          : '0'
      );
      setStock(String(product.stock ?? 0));
      setBadge(product.badge || '');
      setSizes(sizesToInput(product.sizes));
      setSizeStock(stockBySize(product.sizes));
      setIsFeatured(Boolean(product.featured ?? product.isFeatured));
    } else {
      setName('');
      setDescription('');
      setCategoryId('');
      setPrice('');
      setOldPrice('0');
      setStock('0');
      setBadge('');
      setSizes('');
      setSizeStock({});
      setIsFeatured(false);
    }
  }, [open, mode, product]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizeNames = parseSizeNames(sizes);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const editing = mode === 'edit' && product?.id != null;
      const original = editing ? stockBySize(product.sizes) : {};
      // null = unchanged, so stock sold while this form was open is not restored
      const changed = (now, before) => (editing && now === before ? null : now);
      const fields = {
        name,
        description,
        categoryId,
        price,
        oldPrice,
        stock:
          sizeNames.length > 0
            ? editing ? null : 0
            : changed(stock, editing && !product.sizes?.length ? String(product.stock ?? 0) : undefined),
        badge,
        sizes: sizeNames.map((size) => {
          const key = size.toLowerCase();
          return { size, stock: changed(sizeStock[key] ?? '0', original[key]) };
        }),
        isFeatured,
      };
      if (mode === 'edit' && product?.id != null) {
        await updateProduct(product.id, fields);
      } else {
        await createProduct(fields);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} aria-hidden />
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="pf-title">
        <div className={styles.strip} aria-hidden />
        <div className={styles.head}>
          <h2 id="pf-title" className={styles.title}>
            {mode === 'edit' ? 'Edit product' : 'New product'}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span className={styles.label}>Name</span>
            <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Description</span>
            <textarea
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Category</span>
            <select
              className={styles.input}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Choose…</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Price (EGP)</span>
            <input
              className={styles.input}
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Old price</span>
            <input
              className={styles.input}
              type="number"
              min="0"
              step="0.01"
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Badge (optional)</span>
            <input className={styles.input} value={badge} onChange={(e) => setBadge(e.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Sizes (comma-separated)</span>
            <input
              className={styles.input}
              placeholder="S, M, L, XL"
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
            />
          </label>
          {sizeNames.length > 0 ? (
            <div className={styles.field}>
              <span className={styles.label}>Stock per size</span>
              <div className={styles.sizeGrid}>
                {sizeNames.map((size) => {
                  const key = size.toLowerCase();
                  return (
                    <label key={key} className={styles.field}>
                      <span className={styles.label}>{size}</span>
                      <input
                        className={styles.input}
                        type="number"
                        min="0"
                        step="1"
                        value={sizeStock[key] ?? '0'}
                        onChange={(e) => setSizeStock((prev) => ({ ...prev, [key]: e.target.value }))}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          ) : (
            <label className={styles.field}>
              <span className={styles.label}>Stock (no sizes)</span>
              <input
                className={styles.input}
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </label>
          )}
          <label className={styles.row}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span className={styles.label} style={{ margin: 0 }}>
              Featured (isFeatured)
            </span>
          </label>

          {error && <div className={styles.err}>{error}</div>}

          <div className={styles.actions}>
            <button type="button" className={styles.btnGhost} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving ? 'Saving…' : mode === 'edit' ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
