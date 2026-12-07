'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, LogOut, PackageCheck, RefreshCw, ShieldCheck,
  Store, Tags, Users,
} from 'lucide-react';
import { STORE_TYPE_LABELS, type StoreType } from '@/lib/store-types';

type Profile = {
  id: string;
  fullName: string;
  email: string;
  role: string;
};

type Dashboard = {
  customers: number;
  sellers: number;
  pendingStores: number;
  activeProducts: number;
  openOrders: number;
};

type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  role: 'CUSTOMER' | 'SELLER' | 'ADMIN';
  isActive: boolean;
  createdAt: string;
};

type AdminStore = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  registrationNumber: string | null;
  location: string | null;
  storeType: string;
  approvedTypes: StoreType[];
  pendingTypes: StoreType[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  owner: { id: string; fullName: string; email: string; isActive: boolean };
  _count: { products: number; orders: number };
};

type Category = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

type ApiEnvelope<T> = {
  data?: T;
  error?: { message?: string };
};

type Tab = 'overview' | 'customers' | 'stores' | 'categories';

type StoreEditForm = {
  name: string;
  slug: string;
  registrationNumber: string;
  location: string;
  storeType: string;
  description: string;
  imageUrl: string;
};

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
    throw new Error(result.error?.message ?? 'Could not complete the admin request.');
  }
  return result.data;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [customers, setCustomers] = useState<AdminUser[]>([]);
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingStoreId, setEditingStoreId] = useState('');
  const [storeEditForm, setStoreEditForm] = useState<StoreEditForm>({
    name: '',
    slug: '',
    registrationNumber: '',
    location: '',
    storeType: 'OTHER',
    description: '',
    imageUrl: '',
  });

  async function loadAdmin(accessToken?: string) {
    setLoading(true);
    setError('');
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
      router.replace('/signin?next=%2Fadmin');
      setLoading(false);
      return;
    }

    setToken(activeToken);
    try {
      const [me, summary, userResult, storeResult, categoryResult] = await Promise.all([
        apiRequest<{ profile: Profile }>('/api/auth/me', activeToken),
        apiRequest<{ dashboard: Dashboard }>('/api/admin/dashboard', activeToken),
        apiRequest<{ items: AdminUser[] }>('/api/admin/users?role=CUSTOMER&limit=100', activeToken),
        apiRequest<{ items: AdminStore[] }>('/api/admin/stores?limit=100', activeToken),
        apiRequest<{ categories: Category[] }>('/api/admin/categories', activeToken),
      ]);

      if (me.profile.role !== 'ADMIN') {
        router.replace(me.profile.role === 'CUSTOMER' ? '/customer' : me.profile.role === 'SELLER' ? '/seller' : '/');
        return;
      }

      setProfile(me.profile);
      setDashboard(summary.dashboard);
      setCustomers(userResult.items);
      setStores(storeResult.items);
      setCategories(categoryResult.categories);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Could not load the admin dashboard.';
      if (/unauthenticated|invalid token|invalid bearer/i.test(message)) {
        sessionStorage.removeItem('shopora-session');
        router.replace('/signin?next=%2Fadmin');
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAdmin();
    // Load once on entry; refresh is explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setUserActive(user: AdminUser) {
    setBusy(user.id);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ user: { id: string; isActive: boolean } }>(
        `/api/admin/users/${user.id}`,
        token,
        { method: 'PATCH', body: JSON.stringify({ isActive: !user.isActive }) },
      );
      setCustomers((current) => current.map((item) => (
        item.id === user.id ? { ...item, isActive: !item.isActive } : item
      )));
      setNotice(`User ${user.isActive ? 'disabled' : 'enabled'} successfully.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update the user.');
    } finally {
      setBusy('');
    }
  }

  async function moderateStore(store: AdminStore, status: 'APPROVED' | 'REJECTED') {
    setBusy(store.id);
    setError('');
    setNotice('');
    let rejectionReason: string | null = null;
    if (status === 'REJECTED') {
      rejectionReason = window.prompt('Enter a rejection reason:', 'Store does not meet marketplace requirements.');
      if (!rejectionReason?.trim()) {
        setBusy('');
        return;
      }
    }
    try {
      await apiRequest<{ store: AdminStore }>(
        `/api/admin/stores/${store.id}`,
        token,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, rejectionReason }),
        },
      );
      setStores((current) => current.map((item) => (
        item.id === store.id
          ? { ...item, status, rejectionReason: rejectionReason ?? null }
          : item
      )));
      setNotice(`Store ${status === 'APPROVED' ? 'approved' : 'rejected'} successfully.`);
      await loadAdmin(token);
      setBusy('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not moderate the store.');
      setBusy('');
    }
  }

  async function approveStoreType(store: AdminStore, type: StoreType) {
    setBusy(`${store.id}-${type}`);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ store: AdminStore }>(`/api/admin/stores/${store.id}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ approveTypes: [type] }),
      });
      setNotice(`${STORE_TYPE_LABELS[type]} approved for ${store.name}.`);
      await loadAdmin(token);
      setBusy('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not approve the store type.');
      setBusy('');
    }
  }

  function editStore(store: AdminStore) {
    setEditingStoreId(store.id);
    setStoreEditForm({
      name: store.name,
      slug: store.slug,
      registrationNumber: store.registrationNumber ?? '',
      location: store.location ?? '',
      storeType: store.storeType || 'OTHER',
      description: store.description ?? '',
      imageUrl: store.imageUrl ?? '',
    });
  }

  async function saveStore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingStoreId) return;
    setBusy(editingStoreId);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ store: AdminStore }>(`/api/admin/stores/${editingStoreId}`, token, {
        method: 'PATCH',
        body: JSON.stringify({
          ...storeEditForm,
          description: storeEditForm.description || null,
          imageUrl: storeEditForm.imageUrl || null,
        }),
      });
      setEditingStoreId('');
      setNotice('Seller store updated successfully.');
      await loadAdmin(token);
      setBusy('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update the seller store.');
      setBusy('');
    }
  }

  async function deleteStore(store: AdminStore) {
    if (!window.confirm(`Remove seller access for ${store.owner.fullName} and remove ${store.name} from seller management? Existing order history will be retained.`)) return;
    setBusy(store.id);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ id: string; removed: boolean }>(`/api/admin/stores/${store.id}`, token, { method: 'DELETE' });
      setStores((current) => current.filter((item) => item.id !== store.id));
      setNotice(`${store.name} was removed from seller management. The owner's account is now a customer.`);
      await loadAdmin(token);
      setBusy('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not remove the seller.');
      setBusy('');
    }
  }

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get('name') ?? '').trim();
    const slug = String(formData.get('slug') ?? '').trim();
    if (!name || !slug) return;

    setBusy('category');
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{ category: Category }>('/api/admin/categories', token, {
        method: 'POST',
        body: JSON.stringify({ name, slug }),
      });
      setCategories((current) => [...current, result.category].sort((a, b) => a.name.localeCompare(b.name)));
      form.reset();
      setNotice('Category created successfully.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not create the category.');
    } finally {
      setBusy('');
    }
  }

  async function deactivateCategory(category: Category) {
    if (!window.confirm(`Deactivate ${category.name}?`)) return;
    setBusy(category.id);
    setError('');
    setNotice('');
    try {
      await apiRequest<{ category: Category }>(
        `/api/admin/categories/${category.id}`,
        token,
        { method: 'DELETE' },
      );
      setCategories((current) => current.map((item) => (
        item.id === category.id ? { ...item, isActive: false } : item
      )));
      setNotice('Category deactivated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not deactivate the category.');
    } finally {
      setBusy('');
    }
  }

  function signOut() {
    sessionStorage.removeItem('shopora-session');
    router.replace('/signin');
  }

  if (loading) {
    return <main className="admin-page"><div className="admin-loading">Loading admin dashboard…</div></main>;
  }

  if (error && !profile) {
    return (
      <main className="admin-page">
        <div className="admin-loading admin-load-error" role="alert">
          <p>{error}</p>
          <button className="button button-primary" type="button" onClick={() => void loadAdmin()}>
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="brand-symbol"><ShieldCheck size={20} /></span>
          <span>shopora<span className="brand-dot">.</span></span>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <button className={tab === 'overview' ? 'active' : ''} type="button" onClick={() => setTab('overview')}>
            <LayoutDashboard size={17} /> Overview
          </button>
          <button className={tab === 'customers' ? 'active' : ''} type="button" onClick={() => setTab('customers')}>
            <Users size={17} /> Customer management
          </button>
          <button className={tab === 'stores' ? 'active' : ''} type="button" onClick={() => setTab('stores')}>
            <Store size={17} /> Seller management
          </button>
          <button className={tab === 'categories' ? 'active' : ''} type="button" onClick={() => setTab('categories')}>
            <Tags size={17} /> Categories
          </button>
        </nav>
        <button className="admin-signout" type="button" onClick={signOut}>
          <LogOut size={16} /> Sign out
        </button>
      </aside>

      <section className="admin-main">
        <header className="admin-header">
          <div>
            <span className="eyebrow">ADMINISTRATION</span>
            <h1>{tab === 'overview' ? 'Marketplace overview' : tab === 'stores' ? 'Seller management' : tab === 'customers' ? 'Customer management' : `${tab[0].toUpperCase()}${tab.slice(1)} management`}</h1>
          </div>
          <div className="admin-account">
            <span>{profile?.fullName}</span>
            <small>{profile?.email}</small>
          </div>
        </header>

        {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
        {notice && <p className="admin-alert admin-alert-success" role="status">{notice}</p>}

        {tab === 'overview' && dashboard && (
          <div className="admin-overview">
            <div className="admin-stat-grid">
              <article><Users size={20} /><span>Customers</span><strong>{dashboard.customers}</strong></article>
              <article><Store size={20} /><span>Sellers</span><strong>{dashboard.sellers}</strong></article>
              <article><PackageCheck size={20} /><span>Pending stores</span><strong>{dashboard.pendingStores}</strong></article>
              <article><Tags size={20} /><span>Active products</span><strong>{dashboard.activeProducts}</strong></article>
              <article><RefreshCw size={20} /><span>Open orders</span><strong>{dashboard.openOrders}</strong></article>
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="admin-panel">
            <div className="admin-panel-heading"><h2>Customers</h2><span>{customers.length} customers</span></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
                <tbody>
                  {customers.map((user) => (
                    <tr key={user.id}>
                      <td><strong>{user.fullName}</strong><small>{user.email}</small></td>
                      <td><span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span></td>
                      <td><span className={user.isActive ? 'status-active' : 'status-inactive'}>{user.isActive ? 'Active' : 'Disabled'}</span></td>
                      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td>
                        {user.role !== 'ADMIN' && (
                          <button className="admin-action" type="button" disabled={busy === user.id} onClick={() => void setUserActive(user)}>
                            {busy === user.id ? 'Saving…' : user.isActive ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'stores' && (
          <div className="admin-panel">
            <div className="admin-panel-heading"><h2>Seller applications and stores</h2><span>{stores.length} sellers / applications</span></div>
            <div className="admin-store-grid">
              {stores.map((store) => (
                <article className="admin-store-card" key={store.id}>
                  <div className="admin-store-heading">
                    <div><h3>{store.name}</h3><span>/{store.slug}</span></div>
                    <span className={`store-status store-${store.status.toLowerCase()}`}>{store.status}</span>
                  </div>
                  {store.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="admin-store-image" src={store.imageUrl} alt={`${store.name} store`} />
                  )}
                  <p>{store.owner.fullName} · {store.owner.email}</p>
                  <div className="admin-store-details">
                    {store.registrationNumber && <span><strong>Registration:</strong> {store.registrationNumber}</span>}
                    {store.location && <span><strong>Location:</strong> {store.location}</span>}
                    <span><strong>Approved types:</strong> {store.approvedTypes.map((type) => STORE_TYPE_LABELS[type]).join(', ') || 'None'}</span>
                  </div>
                  {store.pendingTypes.length > 0 && (
                    <div className="admin-pending-store-types">
                      <strong>Type requests pending approval</strong>
                      {store.pendingTypes.map((type) => (
                        <div key={type}>
                          <span>{STORE_TYPE_LABELS[type]}</span>
                          {store.status === 'APPROVED' && (
                            <button
                              className="admin-action"
                              type="button"
                              disabled={busy === `${store.id}-${type}`}
                              onClick={() => void approveStoreType(store, type)}
                            >
                              {busy === `${store.id}-${type}` ? 'Approving…' : 'Approve type'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="admin-store-counts"><span>{store._count.products} products</span><span>{store._count.orders} orders</span></div>
                  {editingStoreId === store.id ? (
                    <form className="admin-store-edit-form" onSubmit={saveStore}>
                      <label>Store name<input value={storeEditForm.name} minLength={2} maxLength={120} required onChange={(event) => setStoreEditForm({ ...storeEditForm, name: event.target.value })} /></label>
                      <label>Store slug<input value={storeEditForm.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={140} required onChange={(event) => setStoreEditForm({ ...storeEditForm, slug: event.target.value })} /></label>
                      <label>Registration number<input value={storeEditForm.registrationNumber} minLength={1} maxLength={120} required onChange={(event) => setStoreEditForm({ ...storeEditForm, registrationNumber: event.target.value })} /></label>
                      <label>Location<input value={storeEditForm.location} minLength={2} maxLength={255} required onChange={(event) => setStoreEditForm({ ...storeEditForm, location: event.target.value })} /></label>
                      <label>Store type
                        <select value={storeEditForm.storeType} onChange={(event) => setStoreEditForm({ ...storeEditForm, storeType: event.target.value })}>
                          <option value="CLOTHING">Clothing & Accessories</option>
                          <option value="ELECTRONICS">Electronics</option>
                          <option value="HOME_LIVING">Home & Living</option>
                          <option value="BEAUTY">Beauty & Personal Care</option>
                          <option value="BOOKS_STATIONERY">Books & Stationery</option>
                          <option value="FOOD_GROCERY">Food & Grocery</option>
                          <option value="SPORTS_OUTDOORS">Sports & Outdoors</option>
                          <option value="HANDMADE">Handmade & Crafts</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </label>
                      <label>Description<textarea value={storeEditForm.description} maxLength={5000} onChange={(event) => setStoreEditForm({ ...storeEditForm, description: event.target.value })} /></label>
                      <label>Store image URL<input type="url" value={storeEditForm.imageUrl} maxLength={2048} onChange={(event) => setStoreEditForm({ ...storeEditForm, imageUrl: event.target.value })} /></label>
                      <div className="admin-store-actions">
                        <button type="submit" disabled={busy === store.id}>{busy === store.id ? 'Saving…' : 'Save updates'}</button>
                        <button className="danger" type="button" onClick={() => setEditingStoreId('')}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div className="admin-store-actions">
                      {store.status === 'PENDING' && <button type="button" disabled={busy === store.id} onClick={() => void moderateStore(store, 'APPROVED')}>Approve</button>}
                      {store.status === 'PENDING' && <button className="danger" type="button" disabled={busy === store.id} onClick={() => void moderateStore(store, 'REJECTED')}>Reject</button>}
                      <button type="button" disabled={busy === store.id} onClick={() => editStore(store)}>Edit</button>
                      <button className="danger" type="button" disabled={busy === store.id} onClick={() => void deleteStore(store)}>Delete</button>
                    </div>
                  )}
                  {store.status === 'REJECTED' && store.rejectionReason && <small className="rejection-note">Reason: {store.rejectionReason}</small>}
                </article>
              ))}
              {stores.length === 0 && <p className="admin-empty">No seller stores found.</p>}
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="admin-category-layout">
            <div className="admin-panel">
              <div className="admin-panel-heading"><h2>Categories</h2><span>{categories.length} total</span></div>
              <div className="admin-category-list">
                {categories.map((category) => (
                  <div key={category.id}>
                    <div><strong>{category.name}</strong><small>/{category.slug}</small></div>
                    <div className="admin-category-actions">
                      <span className={category.isActive ? 'status-active' : 'status-inactive'}>{category.isActive ? 'Active' : 'Inactive'}</span>
                      {category.isActive && (
                        <button type="button" disabled={busy === category.id} onClick={() => void deactivateCategory(category)}>Deactivate</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <form className="admin-panel admin-category-form" onSubmit={createCategory}>
              <div className="admin-panel-heading"><h2>Create category</h2></div>
              <label>Category name<input name="name" minLength={2} maxLength={100} required /></label>
              <label>URL slug<input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} required /></label>
              <button className="button button-primary" type="submit" disabled={busy === 'category'}>
                {busy === 'category' ? 'Creating…' : 'Create category'}
              </button>
            </form>
          </div>
        )}
      </section>
    </main>
  );
}
