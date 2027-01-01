import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Check,
  Edit3,
  Eye,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatMoney,
  formatTimestamp,
  slugifyProductId,
  STUDIO_IMAGE_PRESETS,
} from '../lib/catalog';
import { auth, googleProvider } from '../lib/firebase';
import {
  deleteOrderAtomic,
  deleteProduct,
  fetchAdminOrders,
  fetchOrderProof,
  saveProduct,
  saveStoreSettings,
  seedStarterStore,
  updateOrderStatusAtomic,
} from '../lib/storeService';
import {
  ADMIN_EMAIL,
  ORDER_STATUSES,
  type Order,
  type OrderProof,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type StoreSettings,
} from '../types/shop';
import { ProductMedia } from './ProductMedia';

interface AdminViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  liveProducts: Product[];
  hasSeededProducts: boolean;
  settings: StoreSettings;
  onRefreshStore: () => Promise<void>;
}

type AdminTab = 'orders' | 'products' | 'settings';

interface ProductFormState {
  id: string;
  name: string;
  khmerName: string;
  category: ProductCategory;
  price: string;
  description: string;
  imageUrl: string;
  colorsText: string;
  sizesText: string;
  tag: string;
  inStock: boolean;
  featured: boolean;
  sortOrder: string;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: '',
  name: '',
  khmerName: '',
  category: 'backpack',
  price: '36',
  description: '',
  imageUrl: STUDIO_IMAGE_PRESETS[0].url,
  colorsText: 'Washed Black, Raw Stone',
  sizesText: '22L Standard, 28L Oversized',
  tag: 'New Drop',
  inStock: true,
  featured: true,
  sortOrder: '10',
};

export function AdminView({
  user,
  authReady,
  isAdmin,
  liveProducts,
  hasSeededProducts,
  settings,
  onRefreshStore,
}: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Order detail / status edit state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('Pending');
  const [orderNoteDraft, setOrderNoteDraft] = useState('');
  const [orderRefDraft, setOrderRefDraft] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofImage, setProofImage] = useState<OrderProof | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingIsNew, setEditingIsNew] = useState(true);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    shopName: settings.shopName,
    shopKhmerName: settings.shopKhmerName ?? '',
    abaAccountName: settings.abaAccountName,
    abaAccountNumber: settings.abaAccountNumber,
    telegramHandle: settings.telegramHandle,
    phone: settings.phone ?? '',
    deliveryFee: String(settings.deliveryFee),
    freeDeliveryThreshold: String(settings.freeDeliveryThreshold),
    announcement: settings.announcement ?? '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm({
      shopName: settings.shopName,
      shopKhmerName: settings.shopKhmerName ?? '',
      abaAccountName: settings.abaAccountName,
      abaAccountNumber: settings.abaAccountNumber,
      telegramHandle: settings.telegramHandle,
      phone: settings.phone ?? '',
      deliveryFee: String(settings.deliveryFee),
      freeDeliveryThreshold: String(settings.freeDeliveryThreshold),
      announcement: settings.announcement ?? '',
    });
  }, [settings]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3200);
  };

  const loadOrders = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingOrders(true);
    try {
      const list = await fetchAdminOrders();
      setOrders(list);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadOrders();
    }
  }, [authReady, isAdmin, loadOrders]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in could not be completed.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedStore = async () => {
    setSeeding(true);
    try {
      await seedStarterStore();
      await onRefreshStore();
      await loadOrders();
      showNotice('Published starter catalog (6 items) and sample orders ORD-1001, ORD-1002.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to publish starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const openOrderDetail = async (order: Order) => {
    setSelectedOrder(order);
    setOrderStatusDraft(order.status);
    setOrderNoteDraft(order.statusNote ?? '');
    setOrderRefDraft(order.paymentRef ?? '');
    setProofImage(null);
    if (order.hasPaymentSlip) {
      setProofLoading(true);
      try {
        const proof = await fetchOrderProof(order.orderId);
        setProofImage(proof);
      } catch {
        setProofImage(null);
      } finally {
        setProofLoading(false);
      }
    }
  };

  const handleSaveOrderStatus = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      await updateOrderStatusAtomic(
        selectedOrder.orderId,
        orderStatusDraft,
        orderNoteDraft,
        orderRefDraft,
      );
      await loadOrders();
      setSelectedOrder(null);
      showNotice(`Updated ${selectedOrder.orderId} to ${orderStatusDraft}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    try {
      await deleteOrderAtomic(order.orderId, order.hasPaymentSlip);
      setSelectedOrder(null);
      await loadOrders();
      showNotice(`Deleted order ${order.orderId}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to delete order.');
    }
  };

  const openNewProduct = () => {
    setEditingIsNew(true);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      sortOrder: String(liveProducts.length + 1),
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingIsNew(false);
    setProductForm({
      id: product.id,
      name: product.name,
      khmerName: product.khmerName ?? '',
      category: product.category,
      price: String(product.price),
      description: product.description,
      imageUrl: product.imageUrl,
      colorsText: product.colors.join(', '),
      sizesText: product.sizes.join(', '),
      tag: product.tag ?? '',
      inStock: product.inStock,
      featured: product.featured,
      sortOrder: String(product.sortOrder),
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setAuthError('');
    try {
      const id = editingIsNew
        ? (productForm.id.trim() || slugifyProductId(productForm.name))
        : productForm.id.trim();
      const colors = productForm.colorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const sizes = productForm.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await saveProduct(
        {
          id,
          name: productForm.name,
          khmerName: productForm.khmerName,
          category: productForm.category,
          price: Number(productForm.price) || 1,
          description: productForm.description,
          imageUrl: productForm.imageUrl,
          colors: colors.length > 0 ? colors : ['Washed Black'],
          sizes: sizes.length > 0 ? sizes : ['One Size'],
          tag: productForm.tag,
          inStock: productForm.inStock,
          featured: productForm.featured,
          sortOrder: Number(productForm.sortOrder) || 10,
        },
        editingIsNew,
      );
      await onRefreshStore();
      setProductModalOpen(false);
      showNotice(editingIsNew ? `Added "${productForm.name}".` : `Saved "${productForm.name}".`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await deleteProduct(product.id);
      await onRefreshStore();
      showNotice(`Removed "${product.name}".`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings({
        shopName: settingsForm.shopName,
        shopKhmerName: settingsForm.shopKhmerName,
        abaAccountName: settingsForm.abaAccountName,
        abaAccountNumber: settingsForm.abaAccountNumber,
        telegramHandle: settingsForm.telegramHandle,
        phone: settingsForm.phone,
        deliveryFee: Number(settingsForm.deliveryFee) || 0,
        freeDeliveryThreshold: Number(settingsForm.freeDeliveryThreshold) || 0,
        announcement: settingsForm.announcement,
      });
      await onRefreshStore();
      showNotice('Shop & ABA/KHQR settings saved.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to save shop settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady) {
    return (
      <section className="max-w-lg mx-auto px-4 py-20 text-center">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#5C5C57]" />
        <p className="text-sm text-[#5C5C57] mt-3">Checking admin session...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 py-14 md:py-20">
        <div className="bg-white border border-[#E1E1DC] rounded-3xl p-7 md:p-9 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#111111] text-white flex items-center justify-center mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="font-khmer text-xs text-[#5C5C57]">គ្រប់គ្រងហាង · Admin Access</p>
          <h1 className="font-display text-2xl font-bold text-[#111111] mt-1">
            Shop Owner Sign In
          </h1>
          <p className="text-sm text-[#5C5C57] mt-2 leading-relaxed">
            Sign in with your verified Google account to manage products, inspect payment slips, and update customer order statuses.
          </p>

          {authError && (
            <div className="mt-4 p-3 rounded-xl bg-[#FEECEB] border border-[#F5C2C0] text-xs text-[#B3261E] text-left">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full min-h-[48px] px-5 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
          >
            {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
            Sign in with Google
          </button>

          <p className="text-xs text-[#5C5C57] mt-4">
            Authorized shop owner: <span className="font-mono text-[#111111]">{ADMIN_EMAIL}</span>
          </p>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-md mx-auto px-4 py-14 md:py-20">
        <div className="bg-white border border-[#E1E1DC] rounded-3xl p-7 text-center">
          <h1 className="font-display text-xl font-bold text-[#111111]">Access Restricted</h1>
          <p className="text-sm text-[#5C5C57] mt-2">
            Signed in as <span className="font-mono text-[#111111]">{user.email}</span>, which is not authorized to manage No Name Shop.
          </p>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="mt-6 min-h-[44px] px-5 border border-[#DCDCD7] rounded-xl text-sm font-medium text-[#111111] hover:border-[#111111] inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </section>
    );
  }

  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const pendingCount = orders.filter((o) => o.status === 'Pending').length;

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
      {/* Top admin header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E1E1DC]">
        <div>
          <p className="font-khmer text-xs text-[#5C5C57]">
            ផ្ទាំងគ្រប់គ្រង · Signed in as {user.email}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#111111] tracking-tight mt-1">
            Shop Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void onRefreshStore();
              void loadOrders();
            }}
            className="min-h-[40px] px-3.5 bg-white border border-[#DCDCD7] rounded-xl text-xs font-medium text-[#111111] hover:border-[#111111] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="min-h-[40px] px-3.5 bg-white border border-[#DCDCD7] rounded-xl text-xs font-medium text-[#5C5C57] hover:text-[#111111] hover:border-[#111111] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Notices */}
      {feedback && (
        <div className="p-3.5 bg-[#111111] text-white rounded-xl text-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-[#7C93FF] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {authError && (
        <div className="p-3.5 bg-[#FEECEB] border border-[#F5C2C0] text-[#B3261E] rounded-xl text-xs flex items-center justify-between gap-3">
          <span>{authError}</span>
          <button type="button" onClick={() => setAuthError('')} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* First-time database publish banner */}
      {!hasSeededProducts && (
        <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-bold text-[#111111]">
              Initialize live database catalog
            </p>
            <p className="text-xs text-[#5C5C57] mt-1">
              Push the 6 starter products, default ABA/KHQR settings, and sample orders ORD-1001 &amp; ORD-1002 into Firestore so you can edit them anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeedStore}
            disabled={seeding}
            className="min-h-[44px] px-5 bg-[#2B4BFF] text-white text-xs font-medium rounded-xl hover:bg-[#1E38D6] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish Starter Store
          </button>
        </div>
      )}

      {/* Editorial KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C5C57]">Total Orders</p>
          <p className="font-mono text-2xl font-bold text-[#111111] tabular-nums mt-1">
            {orders.length}
          </p>
        </div>
        <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C5C57]">Order Value</p>
          <p className="font-mono text-2xl font-bold text-[#111111] tabular-nums mt-1">
            {formatMoney(totalRevenue)}
          </p>
        </div>
        <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C5C57]">Pending Review</p>
          <p className="font-mono text-2xl font-bold text-[#2B4BFF] tabular-nums mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C5C57]">Live Products</p>
          <p className="font-mono text-2xl font-bold text-[#111111] tabular-nums mt-1">
            {liveProducts.length}
          </p>
        </div>
      </div>

      {/* Sub-tab Segmented Bar */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EFEFEC] rounded-xl border border-[#E1E1DC]">
        {(['orders', 'products', 'settings'] as AdminTab[]).map((id) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] px-4 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                active ? 'bg-white text-[#111111] shadow-xs' : 'text-[#5C5C57] hover:text-[#111111]'
              }`}
            >
              {id === 'orders' ? 'Orders' : id === 'products' ? 'Products' : 'Shop & KHQR'}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', ...ORDER_STATUSES] as ('all' | OrderStatus)[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#5C5C57] border-[#DCDCD7] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                {st === 'all' ? `All (${orders.length})` : st}
              </button>
            ))}
          </div>

          {loadingOrders ? (
            <div className="bg-white border border-[#E1E1DC] rounded-2xl p-12 text-center">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#5C5C57]" />
              <p className="text-xs text-[#5C5C57] mt-2">Loading orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E1E1DC] rounded-2xl p-12 text-center">
              <p className="font-display text-base font-semibold text-[#111111]">No orders yet</p>
              <p className="text-xs text-[#5C5C57] mt-1">
                New customer orders placed at checkout will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E1E1DC] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[680px]">
                  <thead className="bg-[#F6F6F3] border-b border-[#E1E1DC] text-xs font-medium text-[#5C5C57]">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFEC]">
                    {filteredOrders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-[#FAFAFA] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#111111] whitespace-nowrap">
                          {order.orderId}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#111111]">{order.customerName}</p>
                          <p className="text-xs text-[#5C5C57] font-mono">{order.contact}</p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[220px]">
                          <p className="text-xs text-[#111111] truncate">{order.itemSummary}</p>
                          <p className="text-[11px] text-[#5C5C57]">
                            {formatTimestamp(order.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#5C5C57] whitespace-nowrap">
                          {order.paymentMethod === 'ABA_KHQR' ? 'ABA / KHQR' : 'COD'}
                          {order.hasPaymentSlip ? ' · Slip' : ''}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-sm font-semibold text-[#111111] tabular-nums whitespace-nowrap">
                          {formatMoney(order.total)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#2B4BFF] whitespace-nowrap">
                          {order.status}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void openOrderDetail(order)}
                            className="min-h-[36px] px-3 bg-[#F6F6F3] hover:bg-[#111111] text-[#111111] hover:text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5C5C57]">
              Add new custom drops, edit prices, or update available sizes and colors.
            </p>
            <button
              type="button"
              onClick={openNewProduct}
              className="min-h-[42px] px-4 bg-[#111111] text-white text-xs font-medium rounded-xl hover:bg-[#2B4BFF] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>

          {liveProducts.length === 0 ? (
            <div className="bg-white border border-[#E1E1DC] rounded-2xl p-10 text-center">
              <p className="font-display text-base font-semibold text-[#111111]">
                No live products saved yet
              </p>
              <p className="text-xs text-[#5C5C57] mt-1">
                Click &ldquo;Publish Starter Store&rdquo; above or add your first custom product manually.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-[#E1E1DC] rounded-2xl p-4 flex flex-col gap-3"
                >
                  <div className="flex gap-3.5">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EFEFEC] border border-[#E6E6E1] shrink-0">
                      <ProductMedia
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        title={product.name}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-[#5C5C57]">
                        {product.category} · {product.inStock ? 'In Stock' : 'Sold Out'}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#111111] truncate mt-0.5">
                        {product.name}
                      </h3>
                      <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums mt-1">
                        {formatMoney(product.price)}
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#EFEFEC] flex items-center gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => openEditProduct(product)}
                      className="flex-1 min-h-[38px] px-3 bg-[#F6F6F3] hover:bg-[#111111] text-[#111111] hover:text-white rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(product)}
                      aria-label={`Delete ${product.name}`}
                      className="min-h-[38px] w-10 border border-[#DCDCD7] hover:border-[#B3261E] hover:text-[#B3261E] rounded-lg flex items-center justify-center text-[#5C5C57] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Shop & KHQR Settings Tab */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-white border border-[#E1E1DC] rounded-2xl p-5 md:p-7 space-y-4"
        >
          <div className="pb-3 border-b border-[#EFEFEC]">
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Storefront &amp; ABA / KHQR Details
            </h2>
            <p className="text-xs text-[#5C5C57] mt-0.5">
              These details appear in your announcement bar, checkout payment card, and footer.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Shop Name</label>
              <input
                type="text"
                required
                maxLength={60}
                value={settingsForm.shopName}
                onChange={(e) => setSettingsForm({ ...settingsForm, shopName: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Khmer Name</label>
              <input
                type="text"
                maxLength={80}
                value={settingsForm.shopKhmerName}
                onChange={(e) => setSettingsForm({ ...settingsForm, shopKhmerName: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm font-khmer bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">ABA Account Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={settingsForm.abaAccountName}
                onChange={(e) => setSettingsForm({ ...settingsForm, abaAccountName: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">ABA Account Number</label>
              <input
                type="text"
                required
                maxLength={40}
                value={settingsForm.abaAccountNumber}
                onChange={(e) => setSettingsForm({ ...settingsForm, abaAccountNumber: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Telegram Handle</label>
              <input
                type="text"
                required
                maxLength={60}
                value={settingsForm.telegramHandle}
                onChange={(e) => setSettingsForm({ ...settingsForm, telegramHandle: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Shop Phone</label>
              <input
                type="text"
                maxLength={40}
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Delivery Fee ($)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                required
                value={settingsForm.deliveryFee}
                onChange={(e) => setSettingsForm({ ...settingsForm, deliveryFee: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Free Delivery Threshold ($)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="5000"
                required
                value={settingsForm.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, freeDeliveryThreshold: e.target.value })
                }
                className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1">
              Top Announcement Strip
            </label>
            <input
              type="text"
              maxLength={120}
              value={settingsForm.announcement}
              onChange={(e) => setSettingsForm({ ...settingsForm, announcement: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="min-h-[46px] px-6 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] disabled:opacity-50 inline-flex items-center gap-2"
          >
            {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Shop Settings
          </button>
        </form>
      )}

      {/* Order Detail & Status Update Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-6"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="animate-sheet w-full md:max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl md:rounded-2xl p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EFEFEC] pb-3">
              <div>
                <p className="text-xs text-[#5C5C57]">Order Details</p>
                <h2 className="font-mono text-xl font-bold text-[#111111]">
                  {selectedOrder.orderId}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-9 h-9 rounded-lg hover:bg-[#EFEFEC] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#5C5C57]">Customer</span>
                <span className="font-medium text-[#111111]">{selectedOrder.customerName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5C5C57]">Phone / Telegram</span>
                <span className="font-mono text-[#111111]">{selectedOrder.contact}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5C5C57] shrink-0">Address</span>
                <span className="text-[#111111] text-right">{selectedOrder.address}</span>
              </div>
              {selectedOrder.notes && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5C57] shrink-0">Customer Note</span>
                  <span className="text-[#2B4BFF] text-right">{selectedOrder.notes}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 pt-2 border-t border-[#EFEFEC]">
                <span className="text-[#5C5C57]">Total</span>
                <span className="font-mono font-bold text-[#111111]">
                  {formatMoney(selectedOrder.total)} ({selectedOrder.paymentMethod})
                </span>
              </div>
            </div>

            {/* Line Items */}
            <div className="bg-[#F6F6F3] rounded-xl p-3.5 space-y-2">
              {selectedOrder.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#111111]">
                      {item.name} ×{item.quantity}
                    </p>
                    <p className="text-[#5C5C57]">
                      {item.color} · {item.size}
                      {item.customNote ? ` · ${item.customNote}` : ''}
                    </p>
                  </div>
                  <span className="font-mono font-medium text-[#111111] shrink-0">
                    {formatMoney(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Payment Slip Viewer */}
            {selectedOrder.hasPaymentSlip && (
              <div>
                <p className="text-xs font-medium text-[#111111] mb-2">Uploaded Payment Slip</p>
                {proofLoading ? (
                  <div className="p-6 bg-[#F6F6F3] rounded-xl text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#5C5C57]" />
                  </div>
                ) : proofImage ? (
                  <a href={proofImage.dataUrl} target="_blank" rel="noreferrer" className="block">
                    <img
                      src={proofImage.dataUrl}
                      alt="Customer payment slip"
                      className="w-full max-h-72 object-contain rounded-xl border border-[#DCDCD7] bg-[#F6F6F3]"
                    />
                  </a>
                ) : (
                  <p className="text-xs text-[#5C5C57]">Payment slip could not be loaded.</p>
                )}
              </div>
            )}

            {/* Update Status Form */}
            <form onSubmit={handleSaveOrderStatus} className="space-y-3 pt-3 border-t border-[#EFEFEC]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1">Status</label>
                  <select
                    value={orderStatusDraft}
                    onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                    className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1">
                    Payment Ref (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={64}
                    value={orderRefDraft}
                    onChange={(e) => setOrderRefDraft(e.target.value)}
                    placeholder="ABA ref #"
                    className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">
                  Public Tracking Update Note
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={orderNoteDraft}
                  onChange={(e) => setOrderNoteDraft(e.target.value)}
                  placeholder="e.g. Dispatched with rider — ETA 2pm"
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void handleDeleteOrder(selectedOrder)}
                  className="min-h-[42px] px-3.5 text-xs font-medium text-[#B3261E] hover:bg-[#FEECEB] rounded-xl inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
                <button
                  type="submit"
                  disabled={savingOrder}
                  className="min-h-[44px] px-5 bg-[#2B4BFF] text-white text-sm font-medium rounded-xl hover:bg-[#1E38D6] disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {savingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-6"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet w-full md:max-w-xl max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl md:rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFEFEC] pb-3">
              <h2 className="font-display text-lg font-bold text-[#111111]">
                {editingIsNew ? 'Add New Product' : 'Edit Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-[#EFEFEC] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">Khmer Subtitle</label>
                <input
                  type="text"
                  maxLength={100}
                  value={productForm.khmerName}
                  onChange={(e) => setProductForm({ ...productForm, khmerName: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm font-khmer bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">Category</label>
                <select
                  value={productForm.category}
                  onChange={(e) =>
                    setProductForm({ ...productForm, category: e.target.value as ProductCategory })
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                >
                  <option value="backpack">Backpack</option>
                  <option value="bag">Crossbody Bag</option>
                  <option value="hoodie">Hoodie</option>
                  <option value="tee">Tee</option>
                  <option value="accessory">Custom Kit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">Price (USD)</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="5000"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">
                  Colors (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={productForm.colorsText}
                  onChange={(e) => setProductForm({ ...productForm, colorsText: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">
                  Sizes (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={productForm.sizesText}
                  onChange={(e) => setProductForm({ ...productForm, sizesText: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">
                  Short Label (optional)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={productForm.tag}
                  onChange={(e) => setProductForm({ ...productForm, tag: e.target.value })}
                  placeholder="Limited Run, Bestseller..."
                  className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1">Sort Order</label>
                <input
                  type="number"
                  min="0"
                  max="9999"
                  value={productForm.sortOrder}
                  onChange={(e) => setProductForm({ ...productForm, sortOrder: e.target.value })}
                  className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Description</label>
              <textarea
                required
                rows={3}
                maxLength={600}
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Product Photo Preset or URL
              </label>
              <select
                value={
                  STUDIO_IMAGE_PRESETS.some((p) => p.url === productForm.imageUrl)
                    ? productForm.imageUrl
                    : '__custom__'
                }
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setProductForm({ ...productForm, imageUrl: e.target.value });
                  }
                }}
                className="w-full min-h-[42px] px-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl mb-2"
              >
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <option key={preset.label} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
                <option value="__custom__">Custom Image URL</option>
              </select>
              <input
                type="text"
                maxLength={400}
                value={productForm.imageUrl}
                onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                placeholder="/src/assets/images/... or https://..."
                className="w-full min-h-[40px] px-3 text-xs font-mono bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl"
              />
            </div>

            <div className="flex items-center gap-6 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.inStock}
                  onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                  className="w-4 h-4 accent-[#2B4BFF]"
                />
                <span>In Stock</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.featured}
                  onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#2B4BFF]"
                />
                <span>Featured</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEC]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="min-h-[42px] px-4 border border-[#DCDCD7] rounded-xl text-sm font-medium text-[#111111]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="min-h-[42px] px-5 bg-[#111111] text-white rounded-xl text-sm font-medium hover:bg-[#2B4BFF] disabled:opacity-50 inline-flex items-center gap-2"
              >
                {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingIsNew ? 'Add Product' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
