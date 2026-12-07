'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, LogOut, Package, RefreshCw, Settings, ShoppingBag, ShoppingCart, Store,
} from 'lucide-react';
import { STORE_TYPE_LABELS, STORE_TYPES, type StoreType } from '@/lib/store-types';

type CustomerProfile = {
  fullName: string;
  email: string;
  role: string;
};

type Product = {
  id: string;
  name: string;
  price: string;
  imageUrls: string[];
  store: { name: string };
};

type Cart = {
  items: Array<{
    id: string;
    quantity: number;
    product: Product;
  }>;
  total: string;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  total: string;
  createdAt: string;
  store: { name: string };
};

type SellerStoreApplication = {
  id: string;
  name: string;
  registrationNumber: string | null;
  location: string | null;
  storeType: string;
  pendingTypes: StoreType[];
  approvedTypes: StoreType[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  description: string | null;
  imageUrl: string | null;
};

type ApiEnvelope<T> = {
  data?: T;
  error?: { message?: string };
};

class ApiRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function apiRequest<T>(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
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
    throw new ApiRequestError(
      result.error?.message ?? 'Could not load your Shopora account. Please try again.',
      response.status,
    );
  }
  return result.data;
}

const copy = {
  en: {
    dashboard: 'Customer dashboard',
    signOut: 'Sign out',
    greeting: 'Welcome,',
    subtitle: 'Discover products and keep track of your shopping.',
    catalog: 'Shop products',
    catalogText: 'Browse products from approved Shopora sellers.',
    addToCart: 'Add to cart',
    adding: 'Adding…',
    cart: 'Your cart',
    cartEmpty: 'Your cart is empty.',
    checkout: 'Place order',
    checkingOut: 'Placing order…',
    orders: 'Recent orders',
    noOrders: 'You haven’t placed any orders yet.',
    store: 'Store',
    loading: 'Loading your account…',
    loadError: 'We could not load your account.',
    retry: 'Try again',
    added: 'Added to your cart.',
    orderPlaced: 'Your order has been placed.',
    noImage: 'Shopora product',
    total: 'Total',
  },
  si: {
    dashboard: 'පාරිභෝගික පුවරුව',
    signOut: 'ඉවත් වන්න',
    greeting: 'ආයුබෝවන්,',
    subtitle: 'නිෂ්පාදන සොයාගෙන ඔබේ මිලදී ගැනීම් නිරීක්ෂණය කරන්න.',
    catalog: 'නිෂ්පාදන මිලදී ගන්න',
    catalogText: 'අනුමත Shopora විකුණුම්කරුවන්ගේ නිෂ්පාදන බලන්න.',
    addToCart: 'කරත්තයට එක් කරන්න',
    adding: 'එක් කරමින්…',
    cart: 'ඔබේ කරත්තය',
    cartEmpty: 'ඔබේ කරත්තය හිස්ය.',
    checkout: 'ඇණවුම තහවුරු කරන්න',
    checkingOut: 'ඇණවුම යවමින්…',
    orders: 'මෑත ඇණවුම්',
    noOrders: 'ඔබ තවමත් ඇණවුමක් කර නැත.',
    store: 'වෙළඳසැල',
    loading: 'ඔබගේ ගිණුම විවෘත කරමින්…',
    loadError: 'ඔබගේ ගිණුම විවෘත කළ නොහැක.',
    retry: 'නැවත උත්සාහ කරන්න',
    added: 'කරත්තයට එක් කළා.',
    orderPlaced: 'ඔබගේ ඇණවුම යොමු කළා.',
    noImage: 'Shopora නිෂ්පාදනය',
    total: 'එකතුව',
  },
} as const;

function formatPrice(value: string) {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export default function CustomerDashboard() {
  const router = useRouter();
  const [language, setLanguage] = useState<'en' | 'si'>('en');
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Cart>({ items: [], total: '0.00' });
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellerApplication, setSellerApplication] = useState<SellerStoreApplication | null>(null);
  const [sellerSettingsOpen, setSellerSettingsOpen] = useState(false);
  const [sellerForm, setSellerForm] = useState({
    name: '',
    registrationNumber: '',
    location: '',
    storeTypes: ['OTHER'] as StoreType[],
    description: '',
    imageUrl: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyProduct, setBusyProduct] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const labels = copy[language];

  async function loadDashboard(accessToken?: string) {
    setError('');
    setLoading(true);
    let activeToken = accessToken ?? token;

    if (!activeToken) {
      try {
        const session = JSON.parse(sessionStorage.getItem('shopora-session') ?? 'null') as {
          accessToken?: string;
        } | null;
        activeToken = session?.accessToken ?? '';
      } catch {
        activeToken = '';
      }
    }

    if (!activeToken) {
      router.replace('/signin?next=%2Fcustomer');
      setLoading(false);
      return;
    }

    setToken(activeToken);
    try {
      const [profileResult, cartResult, orderResult, productResult] = await Promise.all([
        apiRequest<{ profile: CustomerProfile }>('/api/auth/me', activeToken),
        apiRequest<{ cart: Cart }>('/api/cart', activeToken),
        apiRequest<{ items: Order[] }>('/api/orders?limit=5', activeToken),
        apiRequest<{ items: Product[] }>('/api/products?limit=12', activeToken),
      ]);

      if (profileResult.profile.role !== 'CUSTOMER') {
        router.replace(profileResult.profile.role === 'SELLER' ? '/seller' : profileResult.profile.role === 'ADMIN' ? '/admin' : '/');
        return;
      }

      setProfile(profileResult.profile);
      try {
        const storeResult = await apiRequest<{ store: SellerStoreApplication }>('/api/seller/store', activeToken);
        setSellerApplication(storeResult.store);
        setSellerForm({
          name: storeResult.store.name,
          registrationNumber: storeResult.store.registrationNumber ?? '',
          location: storeResult.store.location ?? '',
          storeTypes: storeResult.store.pendingTypes?.length
            ? storeResult.store.pendingTypes
            : [storeResult.store.storeType as StoreType],
          description: storeResult.store.description ?? '',
          imageUrl: storeResult.store.imageUrl ?? '',
        });
      } catch (storeError) {
        if (!(storeError instanceof ApiRequestError && storeError.status === 404)) throw storeError;
        setSellerApplication(null);
      }
      setCart(cartResult.cart);
      setOrders(orderResult.items);
      setProducts(productResult.items);
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) {
        sessionStorage.removeItem('shopora-session');
        router.replace('/signin?next=%2Fcustomer');
        return;
      }
      setError(requestError instanceof Error ? requestError.message : labels.loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
    // Load once on entry; subsequent refreshes are explicit user actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addToCart(productId: string) {
    setBusyProduct(productId);
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{ cart: Cart }>('/api/cart/items', token, {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      setCart(result.cart);
      setNotice(labels.added);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : labels.loadError);
    } finally {
      setBusyProduct('');
    }
  }

  async function checkout() {
    setCheckingOut(true);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ orders: Order[] }>('/api/orders', token, { method: 'POST' });
      setNotice(labels.orderPlaced);
      await loadDashboard(token);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : labels.loadError);
    } finally {
      setCheckingOut(false);
    }
  }

  async function submitSellerApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyProduct('seller-application');
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{ store: SellerStoreApplication }>('/api/seller/store', token, {
        method: 'POST',
        body: JSON.stringify({
          name: sellerForm.name,
          registrationNumber: sellerForm.registrationNumber,
          location: sellerForm.location,
          storeTypes: sellerForm.storeTypes,
          description: sellerForm.description || null,
          imageUrl: sellerForm.imageUrl || null,
        }),
      });
      setSellerApplication(result.store);
      setSellerSettingsOpen(false);
      setNotice('Seller application submitted for admin approval.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not submit the seller application.');
    } finally {
      setBusyProduct('');
    }
  }

  function signOut() {
    sessionStorage.removeItem('shopora-session');
    router.replace('/signin');
  }

  return (
    <main className="customer-page">
      <header className="customer-header">
        <div className="customer-container customer-header-inner">
          <Link className="brand-mark" href="/" aria-label="Shopora home">
            <span className="brand-symbol"><ShoppingBag size={21} strokeWidth={2.4} /></span>
            <span>shopora<span className="brand-dot">.</span></span>
          </Link>
          <div className="customer-header-actions">
            <span className="customer-header-title">{labels.dashboard}</span>
            <button className="customer-signout" type="button" onClick={() => setSellerSettingsOpen(true)}>
              <Settings size={16} /><span>Settings</span>
            </button>
            <button className="auth-language" type="button" onClick={() => setLanguage(language === 'en' ? 'si' : 'en')}>
              {language === 'en' ? 'සිංහල' : 'English'}
            </button>
            <button className="customer-signout" type="button" onClick={signOut}>
              <LogOut size={16} /><span>{labels.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="customer-container customer-content">
        {loading ? (
          <div className="customer-state" role="status">{labels.loading}</div>
        ) : error && !profile ? (
          <div className="customer-state customer-error-state" role="alert">
            <p>{error || labels.loadError}</p>
            <button className="button button-primary" type="button" onClick={() => void loadDashboard()}>
              <RefreshCw size={16} />{labels.retry}
            </button>
          </div>
        ) : profile ? (
          <>
            <section className="customer-welcome">
              <div>
                <span className="eyebrow">{labels.dashboard}</span>
                <h1>{labels.greeting} {profile.fullName}</h1>
                <p>{labels.subtitle}</p>
              </div>
              <div className="customer-email">{profile.email}</div>
            </section>

            {sellerSettingsOpen && (
              <section className="customer-panel customer-seller-settings">
                <div className="customer-panel-heading">
                  <div>
                    <h2>Become a seller</h2>
                    <p>Submit your store details for admin approval.</p>
                  </div>
                  <Store size={21} />
                </div>

                {sellerApplication && (
                  <p className={`seller-application-status status-${sellerApplication.status.toLowerCase()}`}>
                    Application status: <strong>{sellerApplication.status}</strong>
                    {sellerApplication.status === 'REJECTED' && sellerApplication.rejectionReason
                      ? ` — ${sellerApplication.rejectionReason}`
                      : ''}
                  </p>
                )}

                {sellerApplication?.status !== 'APPROVED' && (
                  <form className="customer-seller-form" onSubmit={submitSellerApplication}>
                    <label>
                      Store name
                      <input value={sellerForm.name} minLength={2} maxLength={120} onChange={(event) => setSellerForm({ ...sellerForm, name: event.target.value })} required />
                    </label>
                    <label>
                      Store registration number
                      <input value={sellerForm.registrationNumber} minLength={1} maxLength={120} onChange={(event) => setSellerForm({ ...sellerForm, registrationNumber: event.target.value })} required />
                    </label>
                    <label>
                      Store location
                      <input value={sellerForm.location} minLength={2} maxLength={255} onChange={(event) => setSellerForm({ ...sellerForm, location: event.target.value })} required />
                    </label>
                    <fieldset className="customer-store-types">
                      <legend>Store selling types (select all that apply)</legend>
                      {STORE_TYPES.map((type) => (
                        <label key={type}>
                          <input
                            type="checkbox"
                            checked={sellerForm.storeTypes.includes(type)}
                            onChange={(event) => setSellerForm({
                              ...sellerForm,
                              storeTypes: event.target.checked
                                ? [...sellerForm.storeTypes, type]
                                : sellerForm.storeTypes.filter((value) => value !== type),
                            })}
                          />
                          {STORE_TYPE_LABELS[type]}
                        </label>
                      ))}
                    </fieldset>
                    <label>
                      Store description
                      <textarea value={sellerForm.description} maxLength={5000} onChange={(event) => setSellerForm({ ...sellerForm, description: event.target.value })} />
                    </label>
                    <label>
                      Store image URL
                      <input type="url" value={sellerForm.imageUrl} maxLength={2048} placeholder="https://example.com/store.jpg" onChange={(event) => setSellerForm({ ...sellerForm, imageUrl: event.target.value })} />
                    </label>
                    <div className="customer-seller-actions">
                      <button className="button button-primary" type="submit" disabled={busyProduct === 'seller-application' || sellerApplication?.status === 'PENDING'}>
                        {sellerApplication?.status === 'PENDING'
                          ? 'Application pending'
                          : busyProduct === 'seller-application'
                            ? 'Submitting…'
                            : sellerApplication?.status === 'REJECTED'
                              ? 'Resubmit application'
                              : 'Submit application'}
                      </button>
                      <button className="customer-signout" type="button" onClick={() => setSellerSettingsOpen(false)}>Close</button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {error && <p className="auth-message auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}

            <div className="customer-layout">
              <section className="customer-panel customer-products">
                <div className="customer-panel-heading">
                  <div>
                    <h2>{labels.catalog}</h2>
                    <p>{labels.catalogText}</p>
                  </div>
                  <ShoppingBag size={21} />
                </div>
                {products.length === 0 ? (
                  <div className="customer-empty">{labels.noImage}</div>
                ) : (
                  <div className="customer-product-grid">
                    {products.map((product) => (
                      <article className="customer-product-card" key={product.id}>
                        {product.imageUrls[0] ? (
                          // Seller image hosts are user-provided; Next Image would require a fixed remote-host allowlist.
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.imageUrls[0]} alt={product.name} loading="lazy" />
                        ) : (
                          <div className="customer-product-placeholder"><Package size={28} /></div>
                        )}
                        <div className="customer-product-info">
                          <p className="customer-product-store">{product.store.name}</p>
                          <h3>{product.name}</h3>
                          <strong>{formatPrice(product.price)}</strong>
                          <button
                            className="customer-add-button"
                            type="button"
                            disabled={busyProduct === product.id}
                            onClick={() => void addToCart(product.id)}
                          >
                            <ShoppingCart size={15} />
                            {busyProduct === product.id ? labels.adding : labels.addToCart}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <aside className="customer-sidebar">
                <section className="customer-panel customer-cart">
                  <div className="customer-panel-heading">
                    <h2>{labels.cart}</h2><ShoppingCart size={20} />
                  </div>
                  {cart.items.length === 0 ? (
                    <p className="customer-empty">{labels.cartEmpty}</p>
                  ) : (
                    <>
                      <ul className="customer-cart-list">
                        {cart.items.map((item) => (
                          <li key={item.id}>
                            <span>{item.product.name} <small>× {item.quantity}</small></span>
                            <strong>{formatPrice((Number(item.product.price) * item.quantity).toFixed(2))}</strong>
                          </li>
                        ))}
                      </ul>
                      <div className="customer-cart-total"><span>{labels.total}</span><strong>{formatPrice(cart.total)}</strong></div>
                      <button className="button button-primary customer-checkout" type="button" disabled={checkingOut} onClick={() => void checkout()}>
                        {checkingOut ? labels.checkingOut : labels.checkout}<ArrowRight size={16} />
                      </button>
                    </>
                  )}
                </section>

                <section className="customer-panel customer-orders">
                  <div className="customer-panel-heading">
                    <h2>{labels.orders}</h2><Package size={20} />
                  </div>
                  {orders.length === 0 ? (
                    <p className="customer-empty">{labels.noOrders}</p>
                  ) : (
                    <ul className="customer-order-list">
                      {orders.map((order) => (
                        <li key={order.id}>
                          <div><strong>{order.orderNumber}</strong><span>{order.store.name} · {order.status}</span></div>
                          <strong>{formatPrice(order.total)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </aside>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
