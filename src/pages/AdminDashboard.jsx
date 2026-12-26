import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getStoredToken, clearStoredToken, getStoredUser, isStoredUserAdmin } from '../api/auth';
import { fetchAllProducts } from '../api/products';
import { fetchAllOrders, updateOrderStatus, ORDER_STATUSES } from '../api/orders';
import { deleteProduct, uploadProductImage } from '../api/productsAdmin';
import ProductFormModal from '../components/admin/ProductFormModal';
import { MiniSparkline, DonutCategories, ProgressBar } from '../components/admin/AdminCharts';
import styles from './AdminDashboard.module.css';

const NAV = [
  {
    group: 'Overview',
    items: [{ id: 'overview', label: 'Dashboard' }],
  },
  {
    group: 'Commerce',
    items: [
      { id: 'catalog', label: 'Catalog' },
      { id: 'orders', label: 'Orders', badge: true },
    ],
  },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const imageInputRef = useRef(null);
  const pendingImageId = useRef(null);

  const [section, setSection] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(null);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);

  const [savingOrderId, setSavingOrderId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [formProduct, setFormProduct] = useState(null);

  const token = getStoredToken();
  const sessionUser = getStoredUser();
  const openAdmin =
    Boolean(token) && isStoredUserAdmin();

  const loadCatalog = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const list = await fetchAllProducts();
      setProducts(list);
    } catch (e) {
      setProductsError(e.message || 'Failed to load products');
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const list = await fetchAllOrders();
      setOrders(list);
    } catch (e) {
      setOrdersError(e.message || 'Failed to load orders');
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!openAdmin) return;
    loadCatalog();
    loadOrders();
  }, [openAdmin, loadCatalog, loadOrders]);

  const revenue = useMemo(
    () =>
      orders.reduce((s, o) => {
        if (o.status === 'cancelled') return s;
        const t = o.total;
        return s + (t != null && !Number.isNaN(Number(t)) ? Number(t) : 0);
      }, 0),
    [orders]
  );

  const categoryBuckets = useMemo(() => {
    const m = {};
    for (const p of products) {
      const k = p.category || '—';
      m[k] = (m[k] || 0) + 1;
    }
    return m;
  }, [products]);

  const categoryCount = Object.keys(categoryBuckets).length;

  const orderSpark = useMemo(() => {
    const vals = orders
      .slice(0, 12)
      .map((o) => (o.total != null && !Number.isNaN(Number(o.total)) ? Number(o.total) : 0))
      .reverse();
    while (vals.length < 7) vals.unshift(0);
    return vals.slice(-7);
  }, [orders]);

  const productSpark = useMemo(() => {
    const n = products.length;
    const base = Math.max(1, n);
    return [base * 0.4, base * 0.55, base * 0.5, base * 0.7, base * 0.65, base * 0.85, base];
  }, [products.length]);

  const pendingCount = useMemo(
    () => orders.filter((o) => /pending/i.test(String(o.status))).length,
    [orders]
  );

  const lowStock = useMemo(
    () => products.filter((p) =>
        p.sizes.length ? p.sizes.some((s) => (s.stock ?? 0) < 5) : (p.stock ?? 0) < 5
      ).length,
    [products]
  );

  const activeOrders = orders.filter((o) => o.status !== 'cancelled').length;
  const avgOrder = activeOrders > 0 ? Math.round(revenue / activeOrders) : 0;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        String(p.name).toLowerCase().includes(q) ||
        String(p.category).toLowerCase().includes(q) ||
        String(p.id).includes(q)
    );
  }, [products, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        String(o.id).includes(q) ||
        String(o.customer).toLowerCase().includes(q) ||
        String(o.status).toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const handleStatusChange = async (order, status) => {
    if (
      status === 'cancelled' &&
      !window.confirm(`Cancel order #${order.id}? Its stock is returned and this cannot be undone.`)
    ) {
      return;
    }
    setSavingOrderId(order.id);
    try {
      await updateOrderStatus(order.id, status);
      await loadOrders();
      if (status === 'cancelled') await loadCatalog();
    } catch (e) {
      window.alert(e.message || 'Could not update the order');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSignOut = () => {
    clearStoredToken();
    navigate('/login', { replace: true });
  };

  const openCreate = () => {
    setFormMode('create');
    setFormProduct(null);
    setFormOpen(true);
  };

  const goNewProduct = () => {
    setSection('catalog');
    openCreate();
  };

  const openEdit = (p) => {
    setFormMode('edit');
    setFormProduct(p);
    setFormOpen(true);
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await deleteProduct(p.id);
      await loadCatalog();
    } catch (e) {
      window.alert(e.message || 'Delete failed');
    }
  };

  const triggerImagePick = (id) => {
    pendingImageId.current = id;
    imageInputRef.current?.click();
  };

  const onImageSelected = async (e) => {
    const file = e.target.files?.[0];
    const id = pendingImageId.current;
    pendingImageId.current = null;
    e.target.value = '';
    if (!file || id == null) return;
    try {
      await uploadProductImage(id, file);
      await loadCatalog();
    } catch (err) {
      window.alert(err.message || 'Upload failed');
    }
  };

  if (!openAdmin) {
    return (
      <div className={styles.gate}>
        <div className={styles.gatePanel}>
          <div className={styles.gateStrip} aria-hidden />
          <h1 className={styles.gateTitle}>Admin</h1>
          <p className={styles.gateText}>
            Sign in with an admin account to open the dashboard.
          </p>
          <Link to="/login" className={styles.gateBtn} data-hover>
            Go to login
          </Link>
          <div className={styles.gateSub}>
            <Link to="/" className={styles.gateLink} data-hover>
              ← Back to shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pageHeading =
    section === 'overview'
      ? 'Dashboard'
      : section === 'catalog'
        ? 'Catalog'
        : 'Orders';

  const showSearch = section === 'catalog' || section === 'orders';

  return (
    <div className={styles.wrap}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className={styles.hiddenFile}
        tabIndex={-1}
        onChange={onImageSelected}
        aria-hidden
      />

      <ProductFormModal
        open={formOpen}
        mode={formMode}
        product={formProduct}
        onClose={() => setFormOpen(false)}
        onSaved={loadCatalog}
      />

      <aside className={styles.sidebar}>
        <Link to="/" className={styles.logoBlock} data-hover>
          <span className={styles.logoMark}>B</span>
          <div>
            <div className={styles.logoEyebrow}>Blvck District</div>
            <div className={styles.logoTitle}>Console</div>
          </div>
        </Link>

        <nav className={styles.nav}>
          {NAV.map((block) => (
            <div key={block.group} className={styles.navGroup}>
              <div className={styles.navGroupLabel}>{block.group}</div>
              {block.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.navBtn} ${section === item.id ? styles.navBtnActive : ''}`}
                  onClick={() => setSection(item.id)}
                  data-hover
                >
                  <span>{item.label}</span>
                  {item.badge && orders.length > 0 && (
                    <span className={styles.navBadge}>{orders.length > 99 ? '99+' : orders.length}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarUser}>
          <div className={styles.avatar}>
            {(sessionUser?.displayName || sessionUser?.email || 'A').slice(0, 2).toUpperCase()}
          </div>
          <div className={styles.sidebarUserMeta}>
            <div className={styles.sidebarUserName}>{sessionUser?.displayName || 'Admin'}</div>
            <div className={styles.sidebarUserRole}>
              {sessionUser?.email || 'Operations'}
            </div>
          </div>
          {token && (
            <button
              type="button"
              className={styles.iconSignOut}
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              ↪
            </button>
          )}
        </div>
        <Link to="/" className={styles.storefrontLink} data-hover>
          View storefront
        </Link>
      </aside>

      <div className={styles.shell}>
        <header className={styles.topBar}>
          <div className={styles.topBarLeft}>
            {showSearch ? (
              <label className={styles.searchWrap}>
                <span className={styles.searchIcon} aria-hidden>
                  ⌕
                </span>
                <input
                  className={styles.searchInput}
                  type="search"
                  placeholder={
                    section === 'catalog' ? 'Search catalog…' : 'Search orders…'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoComplete="off"
                />
              </label>
            ) : (
              <div className={styles.topBarSpacer} />
            )}
          </div>
          <div className={styles.topBarRight}>
            <button type="button" className={styles.btnPrimary} onClick={goNewProduct} data-hover>
              + New product
            </button>
            <div className={styles.userChip} aria-hidden>
              {(sessionUser?.displayName || 'AD').slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className={styles.main}>
          <div className={styles.pageHead}>
            <h1 className={styles.pageTitle}>{pageHeading}</h1>
            {section === 'overview' && (
              <p className={styles.pageSub}>
                Welcome back{sessionUser?.displayName ? `, ${sessionUser.displayName}` : ''}. Here&apos;s your store at a
                glance.
              </p>
            )}
            {section === 'catalog' && (
              <p className={styles.pageSub}>
                {productsLoading ? 'Syncing catalog…' : `${products.length} SKUs · ${categoryCount} categories`}
              </p>
            )}
            {section === 'orders' && (
              <p className={styles.pageSub}>
                {ordersLoading ? 'Loading orders…' : `${orders.length} orders · EGP ${revenue.toLocaleString()} total`}
              </p>
            )}
          </div>

          {section === 'overview' && (
            <>
              <div className={styles.kpiGrid}>
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Total revenue</span>
                    <span className={`${styles.kpiDelta} ${revenue > 0 ? styles.kpiDeltaUp : ''}`}>
                      {orders.length ? 'Live' : '—'}
                    </span>
                  </div>
                  <div className={styles.kpiValue}>EGP {revenue.toLocaleString()}</div>
                  <MiniSparkline values={orderSpark} color="var(--accent)" />
                </div>
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Products</span>
                    <span className={`${styles.kpiDelta} ${styles.kpiDeltaUp}`}>Catalog</span>
                  </div>
                  <div className={styles.kpiValue}>{products.length}</div>
                  <MiniSparkline values={productSpark} color="rgba(100, 200, 255, 0.9)" />
                </div>
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Orders</span>
                    <span className={styles.kpiDelta}>{pendingCount ? `${pendingCount} pending` : '—'}</span>
                  </div>
                  <div className={styles.kpiValue}>{orders.length}</div>
                  <MiniSparkline
                    values={[2, 4, 3, 6, 5, orders.length || 1, Math.max(1, orders.length)].slice(-7)}
                    color="rgba(100, 200, 255, 0.75)"
                  />
                </div>
                <div className={styles.kpiCard}>
                  <div className={styles.kpiTop}>
                    <span className={styles.kpiLabel}>Avg order</span>
                    <span className={`${styles.kpiDelta} ${lowStock > 0 ? styles.kpiDeltaDown : ''}`}>
                      {lowStock ? `${lowStock} low stock` : 'Healthy'}
                    </span>
                  </div>
                  <div className={styles.kpiValue}>
                    {avgOrder ? `EGP ${avgOrder.toLocaleString()}` : '—'}
                  </div>
                  <MiniSparkline
                    values={
                      avgOrder
                        ? [
                            avgOrder * 0.65,
                            avgOrder * 0.78,
                            avgOrder * 0.72,
                            avgOrder,
                            avgOrder * 1.04,
                            avgOrder * 0.96,
                            avgOrder,
                          ]
                        : [0, 0, 0, 0, 0, 0, 0]
                    }
                    color="rgba(255, 180, 80, 0.95)"
                  />
                </div>
              </div>

              <div className={styles.chartRow}>
                <div className={`${styles.panel} ${styles.panelGrow}`}>
                  <div className={styles.panelHeadRow}>
                    <div>
                      <div className={styles.panelKicker}>Performance</div>
                      <div className={styles.panelTitle}>Order totals trend</div>
                    </div>
                  </div>
                  <p className={styles.panelHint}>Recent orders (oldest → newest), by line total.</p>
                  <div className={styles.wideChart}>
                    <MiniSparkline values={orderSpark} color="var(--accent)" height={72} width={280} />
                  </div>
                </div>
                <div className={styles.panel}>
                  <div className={styles.panelHeadRow}>
                    <div>
                      <div className={styles.panelKicker}>Mix</div>
                      <div className={styles.panelTitle}>Catalog by category</div>
                    </div>
                  </div>
                  <DonutCategories buckets={categoryBuckets} />
                </div>
              </div>

              <div className={styles.panel}>
                <div className={styles.panelHeadRow}>
                  <div>
                    <div className={styles.panelKicker}>Targets</div>
                    <div className={styles.panelTitle}>Operational pulse</div>
                  </div>
                </div>
                <div className={styles.goalsGrid}>
                  <div>
                    <ProgressBar label="Catalog depth" value={Math.min(products.length, 80)} max={80} color="var(--accent)" />
                    <ProgressBar
                      label="Order pipeline"
                      value={Math.min(orders.length, 40)}
                      max={40}
                      color="rgba(100, 200, 255, 0.85)"
                    />
                    <ProgressBar
                      label="Fulfillment (non-pending)"
                      value={
                        orders.length
                          ? Math.round(((orders.length - pendingCount) / orders.length) * 100)
                          : 0
                      }
                      max={100}
                      color="rgba(200, 240, 0, 0.55)"
                    />
                  </div>
                  <div className={styles.apiCard}>
                    <div className={styles.apiCardTitle}>API</div>
                    <ul className={styles.apiList}>
                      <li>GET/POST /api/Products</li>
                      <li>GET/PUT/DELETE /api/Products/&#123;id&#125;</li>
                      <li>POST /api/Products/&#123;id&#125;/image</li>
                      <li>GET /api/Orders/all</li>
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}

          {section === 'catalog' && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <div className={styles.panelTitle}>All products</div>
                <button
                  type="button"
                  className={styles.btnAdd}
                  onClick={openCreate}
                  disabled={!token}
                  title={!token ? 'Sign in to add products' : undefined}
                  data-hover
                >
                  + New product
                </button>
              </div>
              {!token && (
                <p className={styles.err} style={{ marginBottom: '0.75rem' }}>
                  Sign in to create, edit, delete, or upload images.
                </p>
              )}
              {productsError && <div className={styles.err}>{productsError}</div>}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{p.name}</td>
                        <td>{p.category}</td>
                        <td>EGP {Number(p.price).toLocaleString()}</td>
                        <td>
                          <div>{p.stock ?? '—'}</div>
                          {p.sizes.length > 0 && (
                            <div>{p.sizes.map((s) => `${s.label}: ${s.stock}`).join(' · ')}</div>
                          )}
                        </td>
                        <td>
                          <div className={styles.tableActions}>
                            <button
                              type="button"
                              className={styles.btnRow}
                              onClick={() => openEdit(p)}
                              disabled={!token}
                              data-hover
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.btnRow}
                              onClick={() => triggerImagePick(p.id)}
                              disabled={!token}
                              data-hover
                            >
                              Image
                            </button>
                            <button
                              type="button"
                              className={`${styles.btnRow} ${styles.btnRowDanger}`}
                              onClick={() => handleDelete(p)}
                              disabled={!token}
                              data-hover
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!productsLoading && !filteredProducts.length && !productsError && (
                  <p className={styles.placeholder} style={{ padding: '1rem 0' }}>
                    {searchQuery.trim() ? 'No matches.' : 'No rows — check API or proxy.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {section === 'orders' && (
            <div className={styles.panel}>
              <div className={styles.panelTitle}>All orders</div>
              {ordersError && <div className={styles.err}>{ordersError}</div>}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Delivery</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((row) => (
                      <tr key={String(row.id)}>
                        <td>{row.id}</td>
                        <td>
                          <div>{row.customer}</div>
                          <div>{row.email}</div>
                        </td>
                        <td>
                          <div>{row.phone}</div>
                          <div>{row.address}</div>
                          {row.notes && <div>Note: {row.notes}</div>}
                        </td>
                        <td>
                          {row.items.map((it, i) => (
                            <div key={i}>
                              {it.quantity} × {it.productName}
                              {it.size ? ` (${it.size})` : ''}
                            </div>
                          ))}
                        </td>
                        <td>
                          {row.total != null && !Number.isNaN(row.total)
                            ? `EGP ${row.total.toLocaleString()}`
                            : '—'}
                        </td>
                        <td>
                          <select
                            className={styles.statusSelect}
                            aria-label={`Status of order ${row.id}`}
                            value={row.status}
                            disabled={savingOrderId === row.id || row.status === 'cancelled'}
                            onChange={(e) => handleStatusChange(row, e.target.value)}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>{row.created}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!ordersLoading && !filteredOrders.length && !ordersError && (
                  <p className={styles.placeholder} style={{ padding: '1rem 0' }}>
                    {searchQuery.trim() ? 'No matches.' : 'No orders yet — or check token / API permissions.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
