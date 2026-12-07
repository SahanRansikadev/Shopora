'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Boxes, LayoutDashboard, LogOut, Package, RefreshCw, ShoppingBag,
  Store, TrendingUp,
} from 'lucide-react';
import { STORE_TYPE_LABELS, STORE_TYPES, type StoreType } from '@/lib/store-types';

type Profile = { fullName: string; email: string; role: string };
type Category = { id: string; name: string; slug: string };
type SellerStore = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  approvedTypes: StoreType[];
  pendingTypes: StoreType[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  _count?: { products: number; orders: number };
};
type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  stock: number;
  imageUrls: string[];
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  category: { id: string; name: string; slug: string };
};
type Order = {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  total: string;
  trackingNote: string | null;
  createdAt: string;
  customer: { fullName: string; email: string };
  items: Array<{ id: string; productName: string; quantity: number; unitPrice: string }>;
};
type ApiEnvelope<T> = { data?: T; error?: { message?: string } };

class ApiRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

async function apiRequest<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const result = await response.json() as ApiEnvelope<T>;
  if (!response.ok || result.data === undefined) {
    throw new ApiRequestError(result.error?.message ?? 'Could not complete the request.', response.status);
  }
  return result.data;
}

function formatPrice(value: string) {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const emptyProduct = {
  name: '',
  slug: '',
  categoryId: '',
  description: '',
  price: '',
  stock: '0',
  imageUrls: '',
  status: 'DRAFT' as Product['status'],
};

export default function SellerDashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<SellerStore | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<'overview' | 'store' | 'products' | 'orders'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [storeImageUrl, setStoreImageUrl] = useState('');
  const [requestTypes, setRequestTypes] = useState<StoreType[]>([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState('');

  async function loadDashboard(accessToken?: string) {
    setError('');
    setNotice('');
    setLoading(true);
    let activeToken = accessToken ?? token;
    if (!activeToken) {
      try {
        const session = JSON.parse(sessionStorage.getItem('shopora-session') ?? 'null') as { accessToken?: string } | null;
        activeToken = session?.accessToken ?? '';
      } catch {
        activeToken = '';
      }
    }
    if (!activeToken) {
      router.replace('/signin?next=%2Fseller');
      setLoading(false);
      return;
    }
    setToken(activeToken);
    try {
      const profileResult = await apiRequest<{ profile: Profile }>('/api/auth/me', activeToken);
      if (profileResult.profile.role !== 'SELLER') {
        router.replace(profileResult.profile.role === 'ADMIN' ? '/admin' : '/customer');
        return;
      }
      setProfile(profileResult.profile);

      const [storeResult, categoryResult, orderResult] = await Promise.all([
        apiRequest<{ store: SellerStore }>('/api/seller/store', activeToken),
        apiRequest<{ categories: Category[] }>('/api/categories', activeToken),
        apiRequest<{ items: Order[] }>('/api/seller/orders?limit=100', activeToken),
      ]);
      setStore(storeResult.store);
      setStoreName(storeResult.store.name);
      setStoreSlug(storeResult.store.slug);
      setStoreDescription(storeResult.store.description ?? '');
      setStoreImageUrl(storeResult.store.imageUrl ?? '');
      setRequestTypes([]);
      setCategories(categoryResult.categories);
      setOrders(orderResult.items);

      if (storeResult.store.status === 'APPROVED') {
        try {
          const productResult = await apiRequest<{ items: Product[] }>('/api/seller/products?limit=100', activeToken);
          setProducts(productResult.items);
        } catch (requestError) {
          if (!(requestError instanceof ApiRequestError && requestError.status === 403)) throw requestError;
          setProducts([]);
        }
      } else {
        setProducts([]);
      }
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) {
        sessionStorage.removeItem('shopora-session');
        router.replace('/signin?next=%2Fseller');
        return;
      }
      setError(requestError instanceof Error ? requestError.message : 'We could not load seller data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
    // Load once on entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveStore(event: FormEvent) {
    event.preventDefault();
    setBusy('store');
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{ store: SellerStore }>('/api/seller/store', token, {
        method: 'PATCH',
        body: JSON.stringify({
          name: storeName,
          slug: storeSlug,
          description: storeDescription || null,
          imageUrl: storeImageUrl || null,
          requestTypes,
        }),
      });
      setStore(result.store);
      setRequestTypes([]);
      setNotice(requestTypes.length ? 'Store details saved. New selling types are pending admin approval.' : 'Store details updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update the store.');
    } finally {
      setBusy('');
    }
  }

  async function saveProduct(event: FormEvent) {
      event.preventDefault();
      setBusy('product');
      setError('');
      setNotice('');
      try {
        const payload = {
          categoryId: productForm.categoryId,
          name: productForm.name,
          slug: productForm.slug || slugify(productForm.name),
          description: productForm.description || undefined,
          price: Number(productForm.price),
          stock: Number(productForm.stock),
          imageUrls: productForm.imageUrls
            .split(/[\n,]/)
            .map((url) => url.trim())
            .filter(Boolean),
          status: productForm.status,
        };
        if (editingProductId) {
          await apiRequest<{ product: Product }>(`/api/seller/products/${editingProductId}`, token, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
          setNotice('Product updated.');
        } else {
          await apiRequest<{ product: Product }>('/api/seller/products', token, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setNotice('Product created.');
        }
        setEditingProductId('');
        setProductForm(emptyProduct);
        await loadDashboard(token);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Could not save the product.');
      } finally {
        setBusy('');
      }
    }

    function editProduct(product: Product) {
      setEditingProductId(product.id);
      setProductForm({
        name: product.name,
        slug: product.slug,
        categoryId: product.category.id,
        description: product.description ?? '',
        price: product.price,
        stock: String(product.stock),
        imageUrls: product.imageUrls.join('\n'),
        status: product.status,
      });
    }

    async function archiveProduct(productId: string) {
      setBusy(`archive-${productId}`);
      setError('');
      setNotice('');
      try {
        await apiRequest<{ id: string; status: string }>(`/api/seller/products/${productId}`, token, { method: 'DELETE' });
        setNotice('Product archived.');
        await loadDashboard(token);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Could not archive the product.');
      } finally {
        setBusy('');
      }
    }

    async function updateOrder(orderId: string, status: Order['status']) {
      setBusy(`order-${orderId}`);
      setError('');
      setNotice('');
      try {
        await apiRequest<{ order: Order }>(`/api/seller/orders/${orderId}`, token, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        setNotice('Order status updated.');
        await loadDashboard(token);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Could not update the order.');
      } finally {
        setBusy('');
      }
    }

    function signOut() {
      sessionStorage.removeItem('shopora-session');
      router.replace('/signin');
    }

    const approved = store?.status === 'APPROVED';
    const activeProducts = products.filter((product) => product.status === 'ACTIVE').length;
    const pendingOrders = orders.filter((order) => order.status === 'PENDING').length;
    const revenue = orders
      .filter((order) => order.status !== 'CANCELLED')
      .reduce((total, order) => total + Number(order.total), 0);

    function orderStatusOptions(status: Order['status']) {
      const options: Record<Order['status'], Order['status'][]> = {
        PENDING: ['CONFIRMED', 'CANCELLED'],
        CONFIRMED: ['PROCESSING', 'CANCELLED'],
        PROCESSING: ['SHIPPED', 'CANCELLED'],
        SHIPPED: ['DELIVERED'],
        DELIVERED: [],
        CANCELLED: [],
      };
      return options[status];
    }

    return (
      <main className="seller-page">
        <aside className="seller-sidebar">
          <Link className="seller-brand" href="/" aria-label="Shopora home">
            <span className="brand-symbol"><ShoppingBag size={20} /></span>
            <span>shopora.</span>
          </Link>
          <nav className="seller-nav" aria-label="Seller navigation">
            <button className={tab === 'overview' ? 'active' : ''} type="button" onClick={() => setTab('overview')}><LayoutDashboard size={17} />Overview</button>
            <button className={tab === 'store' ? 'active' : ''} type="button" onClick={() => setTab('store')}><Store size={17} />Store</button>
            <button className={tab === 'products' ? 'active' : ''} type="button" onClick={() => setTab('products')}><Package size={17} />Products</button>
            <button className={tab === 'orders' ? 'active' : ''} type="button" onClick={() => setTab('orders')}><Boxes size={17} />Orders</button>
          </nav>
          <button className="seller-signout" type="button" onClick={signOut}><LogOut size={16} />Sign out</button>
        </aside>

        <section className="seller-main">
          {loading ? (
            <div className="seller-loading" role="status">Loading seller dashboard…</div>
          ) : error && !profile ? (
            <div className="seller-loading seller-load-error" role="alert">
              <p>{error}</p>
              <button className="button button-primary" type="button" onClick={() => void loadDashboard()}>
                <RefreshCw size={16} />Try again
              </button>
            </div>
          ) : profile ? (
            <>
              <header className="seller-header">
                <div>
                  <span className="eyebrow">Seller dashboard</span>
                  <h1>{tab === 'overview' ? `Welcome, ${profile.fullName}` : tab[0].toUpperCase() + tab.slice(1)}</h1>
                </div>
                <div className="seller-account">
                  {profile.email}
                  <small>{store?.status ?? 'PENDING'} store</small>
                </div>
              </header>

              {error && <p className="seller-alert seller-alert-error" role="alert">{error}</p>}
              {notice && <p className="seller-alert seller-alert-success" role="status">{notice}</p>}

              {store?.status === 'PENDING' && (
                <div className="seller-store-notice">
                  Your store is awaiting admin approval. You can update its details, but product publishing becomes available after approval.
                </div>
              )}
              {store?.status === 'REJECTED' && (
                <div className="seller-store-notice">
                  Your store was rejected: {store.rejectionReason ?? 'No reason was provided.'} Update the store details and contact an administrator.
                </div>
              )}

              {tab === 'overview' && (
                <>
                  <div className="seller-stat-grid">
                    <article><Store /><span>Store status</span><strong>{store?.status ?? '—'}</strong></article>
                    <article><Package /><span>Active products</span><strong>{activeProducts}</strong></article>
                    <article><Boxes /><span>Pending orders</span><strong>{pendingOrders}</strong></article>
                    <article><TrendingUp /><span>Gross revenue</span><strong>{formatPrice(revenue.toFixed(2))}</strong></article>
                  </div>
                  <div className="seller-panel" style={{ marginTop: 16 }}>
                    <div className="seller-panel-heading"><h2>Recent orders</h2><span>{orders.length} total</span></div>
                    {orders.length === 0 ? <p className="seller-empty">No orders have been placed yet.</p> : (
                      <div className="seller-table-wrap">
                        <table className="seller-table">
                          <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th></tr></thead>
                          <tbody>{orders.slice(0, 8).map((order) => (
                            <tr key={order.id}>
                              <td><strong>{order.orderNumber}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></td>
                              <td><strong>{order.customer.fullName}</strong><small>{order.customer.email}</small></td>
                              <td><span className={`seller-status ${order.status.toLowerCase()}`}>{order.status}</span></td>
                              <td><strong>{formatPrice(order.total)}</strong></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}

              {tab === 'store' && (
                <div className="seller-layout">
                  <section className="seller-panel">
                    <div className="seller-panel-heading"><h2>Store status</h2><span className={`seller-status ${store?.status.toLowerCase()}`}>{store?.status}</span></div>
                    {store?.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="seller-store-image" src={store.imageUrl} alt={`${store.name} store`} />
                    ) : (
                      <div className="seller-store-image-placeholder"><Store size={32} /><span>No store image</span></div>
                    )}
                    <p className="seller-empty">{store?.description || 'No store description has been added.'}</p>
                    <p className="seller-empty">/{store?.slug}</p>
                    <p className="seller-empty"><strong>Approved selling types:</strong> {store?.approvedTypes.length ? store.approvedTypes.map((type) => STORE_TYPE_LABELS[type]).join(', ') : 'None'}</p>
                    <p className="seller-empty"><strong>Pending type requests:</strong> {store?.pendingTypes.length ? store.pendingTypes.map((type) => STORE_TYPE_LABELS[type]).join(', ') : 'None'}</p>
                    {store?.rejectionReason && <p className="seller-empty">Reason: {store.rejectionReason}</p>}
                  </section>
                  <section className="seller-panel">
                    <div className="seller-panel-heading"><h2>Store details</h2></div>
                    <form className="seller-form" onSubmit={saveStore}>
                      <label>Store name<input value={storeName} minLength={2} maxLength={120} onChange={(event) => setStoreName(event.target.value)} required /></label>
                      <label>Store slug<input value={storeSlug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={140} onChange={(event) => setStoreSlug(event.target.value)} required /></label>
                      <label>Description<textarea value={storeDescription} maxLength={5000} onChange={(event) => setStoreDescription(event.target.value)} /></label>
                      <label>Store image URL<input type="url" value={storeImageUrl} maxLength={2048} placeholder="https://example.com/store-image.jpg" onChange={(event) => setStoreImageUrl(event.target.value)} /></label>
                      <fieldset className="seller-request-types">
                        <legend>Request additional selling types</legend>
                        {STORE_TYPES.filter((type) => (
                          !store?.approvedTypes.includes(type) && !store?.pendingTypes.includes(type)
                        )).map((type) => (
                          <label key={type}>
                            <input
                              type="checkbox"
                              checked={requestTypes.includes(type)}
                              onChange={(event) => setRequestTypes(event.target.checked
                                ? [...requestTypes, type]
                                : requestTypes.filter((value) => value !== type))}
                            />
                            {STORE_TYPE_LABELS[type]}
                          </label>
                        ))}
                        {store?.pendingTypes.length ? <small>Pending requests require admin approval before their categories become available.</small> : null}
                      </fieldset>
                      <div className="seller-store-form-actions">
                        <button className="button button-primary" type="submit" disabled={busy === 'store'}>{busy === 'store' ? 'Saving…' : 'Save store'}</button>
                      </div>
                    </form>
                  </section>
                </div>
              )}

              {tab === 'products' && (
                <div className="seller-layout">
                  <section className="seller-panel">
                    <div className="seller-panel-heading"><h2>{editingProductId ? 'Edit product' : 'Add product'}</h2></div>
                    {!approved ? (
                      <p className="seller-store-notice">Product management is available after your store is approved.</p>
                    ) : (
                      <form className="seller-form" onSubmit={saveProduct}>
                        <p className="seller-empty">Choose from the active categories available in the marketplace.</p>
                        <label>Name<input value={productForm.name} minLength={2} maxLength={180} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} required /></label>
                        <label>Slug<input value={productForm.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={200} placeholder="Created automatically" onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} /></label>
                        <label>Category
                          <select value={productForm.categoryId} onChange={(event) => setProductForm({ ...productForm, categoryId: event.target.value })} required>
                            <option value="">Select category</option>
                            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                          </select>
                        </label>
                        {categories.length === 0 && <p className="seller-empty">No active product categories are available. Contact an administrator to add a category.</p>}
                        <label>Description<textarea value={productForm.description} maxLength={10000} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
                        <div className="seller-form-grid">
                          <label>Price (LKR)<input type="number" min="0.01" max="99999999.99" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} required /></label>
                          <label>Stock<input type="number" min="0" max="1000000" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} required /></label>
                        </div>
                        <label>Status
                          <select value={productForm.status} onChange={(event) => setProductForm({ ...productForm, status: event.target.value as Product['status'] })}>
                            <option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option>
                          </select>
                        </label>
                        <label>Image URLs<textarea value={productForm.imageUrls} placeholder="One URL per line" onChange={(event) => setProductForm({ ...productForm, imageUrls: event.target.value })} /></label>
                        <div className="seller-actions">
                          <button className="button button-primary" type="submit" disabled={busy === 'product'}>{busy === 'product' ? 'Saving…' : editingProductId ? 'Save product' : 'Create product'}</button>
                          {editingProductId && <button className="seller-action" type="button" onClick={() => { setEditingProductId(''); setProductForm(emptyProduct); }}>Cancel</button>}
                        </div>
                      </form>
                    )}
                  </section>

                  <section className="seller-panel">
                    <div className="seller-panel-heading"><h2>Catalog</h2><span>{products.length} products</span></div>
                    {products.length === 0 ? <p className="seller-empty">No products have been added.</p> : (
                      <div className="seller-table-wrap">
                        <table className="seller-table">
                          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
                          <tbody>{products.map((product) => (
                            <tr key={product.id}>
                              <td><strong>{product.name}</strong><small>/{product.slug}</small></td>
                              <td>{product.category.name}</td>
                              <td>{formatPrice(product.price)}</td>
                              <td>{product.stock}</td>
                              <td><span className={`seller-status ${product.status.toLowerCase()}`}>{product.status}</span></td>
                              <td><div className="seller-actions">
                                <button className="seller-action" type="button" onClick={() => editProduct(product)}>Edit</button>
                                {product.status !== 'ARCHIVED' && <button className="seller-action danger" type="button" disabled={busy === `archive-${product.id}`} onClick={() => void archiveProduct(product.id)}>Archive</button>}
                              </div></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {tab === 'orders' && (
                <section className="seller-panel">
                  <div className="seller-panel-heading"><h2>Store orders</h2><span>{orders.length} total</span></div>
                  {orders.length === 0 ? <p className="seller-empty">No orders have been placed yet.</p> : (
                    <div className="seller-table-wrap">
                      <table className="seller-table">
                        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
                        <tbody>{orders.map((order) => (
                          <tr key={order.id}>
                            <td><strong>{order.orderNumber}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></td>
                            <td><strong>{order.customer.fullName}</strong><small>{order.customer.email}</small></td>
                            <td>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(', ')}</td>
                            <td><strong>{formatPrice(order.total)}</strong></td>
                            <td><span className={`seller-status ${order.status.toLowerCase()}`}>{order.status}</span></td>
                            <td>
                              {orderStatusOptions(order.status).length > 0 ? (
                                <select
                                  className="seller-action"
                                  value=""
                                  disabled={busy === `order-${order.id}`}
                                  onChange={(event) => void updateOrder(order.id, event.target.value as Order['status'])}
                                >
                                  <option value="">Choose status</option>
                                  {orderStatusOptions(order.status).map((status) => <option key={status} value={status}>{status}</option>)}
                                </select>
                              ) : <small>Complete</small>}
                            </td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          ) : null}
        </section>
      </main>
    );
  }

