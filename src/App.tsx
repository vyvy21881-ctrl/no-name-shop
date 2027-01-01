import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, Check, PackageCheck, Search } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { TrackOrderView } from './components/TrackOrderView';
import { AdminView } from './components/AdminView';
import {
  DEFAULT_STORE_SETTINGS,
  HERO_IMAGE,
  STARTER_PRODUCTS,
} from './lib/catalog';
import { auth } from './lib/firebase';
import {
  checkIsAdminUser,
  fetchProducts,
  fetchStoreSettings,
} from './lib/storeService';
import {
  PRODUCT_CATEGORIES,
  type AppView,
  type CartItem,
  type OrderTracking,
  type Product,
  type ProductCategory,
  type StoreSettings,
} from './types/shop';

const CART_STORAGE_KEY = 'no_name_shop_cart_v1';
const RECENT_ORDERS_KEY = 'no_name_shop_recent_orders_v1';

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadRecentOrderIds(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function getInitialViewFromUrl(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    const adminParam = params.get('admin');
    const path = window.location.pathname.replace(/\/+$/, '');
    const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (adminParam === '1' || adminParam === 'true' || params.get('view') === 'admin' || path === '/admin' || hash === 'admin') {
      return 'admin';
    }
  } catch {
    // Fallback to storefront
  }
  return 'shop';
}

function StoreApp() {
  const [activeView, setActiveView] = useState<AppView>(getInitialViewFromUrl);
  const [trackInitialId, setTrackInitialId] = useState('');

  // Storefront data
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Filters & search
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Cart & modals
  const [cart, setCart] = useState<CartItem[]>(loadSavedCart);
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>(loadRecentOrderIds);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState('');

  // Auth readiness gate
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadStorefront = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prodList, shopSettings] = await Promise.all([
        fetchProducts(),
        fetchStoreSettings(),
      ]);
      setLiveProducts(prodList);
      setSettings(shopSettings);
    } catch {
      // Keep starter preview if offline or rules not yet seeded
      setLiveProducts([]);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  useEffect(() => {
    const syncViewFromUrl = () => {
      if (getInitialViewFromUrl() === 'admin') {
        setActiveView('admin');
      }
    };
    window.addEventListener('popstate', syncViewFromUrl);
    window.addEventListener('hashchange', syncViewFromUrl);
    return () => {
      window.removeEventListener('popstate', syncViewFromUrl);
      window.removeEventListener('hashchange', syncViewFromUrl);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminStatus = await checkIsAdminUser(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified,
        );
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(recentOrderIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentOrderIds]);

  const products = liveProducts.length > 0 ? liveProducts : STARTER_PRODUCTS;

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.khmerName ?? '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryFilter, searchTerm]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  };

  const handleAddToCart = ({
    product,
    color,
    size,
    quantity,
    customNote,
  }: {
    product: Product;
    color: string;
    size: string;
    quantity: number;
    customNote?: string;
  }) => {
    const key = `${product.id}__${color}__${size}__${customNote ?? ''}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          category: product.category,
          color,
          size,
          quantity,
          customNote,
        },
      ];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const handleQuickAdd = (product: Product) => {
    handleAddToCart({
      product,
      color: product.colors[0] ?? 'Washed Black',
      size: product.sizes[0] ?? 'One Size',
      quantity: 1,
    });
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const navigate = (view: AppView) => {
    setActiveView(view);
    try {
      const url = new URL(window.location.href);
      if (view === 'admin') {
        url.searchParams.set('admin', '1');
      } else {
        url.searchParams.delete('admin');
        url.searchParams.delete('view');
        if (url.pathname.replace(/\/+$/, '') === '/admin') {
          url.pathname = '/';
        }
        if (url.hash.replace(/^#\/?/, '').toLowerCase() === 'admin') {
          url.hash = '';
        }
      }
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API errors in restricted contexts
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderSuccess = (order: OrderTracking) => {
    setCart([]);
    setRecentOrderIds((prev) => [order.orderId, ...prev.filter((id) => id !== order.orderId)].slice(0, 6));
  };

  const handleTrackOrder = (orderId: string) => {
    setTrackInitialId(orderId);
    navigate('track');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F3] text-[#111111] pb-16 md:pb-0">
      {/* Slim announcement strip (non-sticky so mobile sticky cap stays <= 15%) */}
      {activeView === 'shop' && settings.announcement && (
        <div className="bg-[#111111] text-white/95 text-[11px] sm:text-xs py-2 px-4 text-center">
          <span className="font-medium">{settings.announcement}</span>
        </div>
      )}

      <Header
        activeView={activeView}
        cartCount={cartCount}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'shop' && (
          <>
            {/* Hero Campaign Section */}
            <section className="max-w-7xl mx-auto px-4 md:px-8 pt-6 md:pt-10 pb-10 md:pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                {/* Left Editorial Copy */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E1E1DC] rounded-3xl p-6 md:p-9">
                  <div>
                    <p className="font-khmer text-sm font-medium text-[#5C5C57]">
                      {settings.shopKhmerName || 'ហាងគ្មានឈ្មោះ'} · Sa'ang, Kandal
                    </p>
                    <h1 className="font-display text-[clamp(2.1rem,4vw,3.35rem)] font-bold text-[#111111] tracking-tight leading-[1.06] mt-3 text-balance">
                      Custom canvas packs built for the daily drop.
                    </h1>
                    <p className="text-sm md:text-[15px] text-[#5C5C57] leading-relaxed mt-4 max-w-[44ch]">
                      Enzyme-washed heavyweight backpacks and boxy Y2K grunge apparel. Customize with monogram stitching, pay via ABA / KHQR or COD, and track every order live.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <a
                      href="#collection"
                      className="min-h-[46px] px-6 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Shop Collection
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => navigate('track')}
                      className="min-h-[46px] px-5 bg-[#F6F6F3] border border-[#DCDCD7] text-[#111111] text-sm font-medium rounded-xl hover:border-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <PackageCheck className="w-4 h-4" />
                      Track Order
                    </button>
                  </div>
                </div>

                {/* Right Editorial Photography */}
                <div className="lg:col-span-7 relative rounded-3xl overflow-hidden bg-[#E8E8E4] border border-[#E1E1DC] aspect-[16/10] lg:aspect-auto lg:min-h-[430px]">
                  <img
                    src={HERO_IMAGE}
                    alt="No Name Shop custom washed-black canvas backpack on concrete plinth"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 via-black/25 to-transparent flex items-end justify-between p-5 md:p-6">
                    <div>
                      <p className="text-[11px] text-white/80">Featured Drop</p>
                      <p className="font-display text-base md:text-lg font-bold text-white">
                        Archive Canvas Series
                      </p>
                    </div>
                    <span className="font-mono text-xs text-white/95 tabular-nums">
                      From 7.50$
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean unboxed trust strip directly under hero */}
              <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 border-y border-[#E1E1DC] py-4 text-xs">
                <div>
                  <p className="font-semibold text-[#111111]">Custom Stitching</p>
                  <p className="text-[#5C5C57] mt-0.5">Add initials or patch note free</p>
                </div>
                <div>
                  <p className="font-semibold text-[#111111]">ABA / KHQR &amp; COD</p>
                  <p className="text-[#5C5C57] mt-0.5">Upload slip or pay on arrival</p>
                </div>
                <div>
                  <p className="font-semibold text-[#111111]">Live Order Tracking</p>
                  <p className="text-[#5C5C57] mt-0.5">Pending → Delivered via ID</p>
                </div>
                <div>
                  <p className="font-semibold text-[#111111]">Direct Telegram</p>
                  <p className="text-[#5C5C57] font-mono mt-0.5">{settings.telegramHandle}</p>
                </div>
              </div>
            </section>

            {/* Featured Collection Grid */}
            <section
              id="collection"
              className="max-w-7xl mx-auto px-4 md:px-8 pb-16 scroll-mt-20"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs text-[#5C5C57]">
                    Catalog · <span className="font-mono tabular-nums">{filteredProducts.length}</span> pieces
                  </p>
                  <h2 className="font-display text-2xl md:text-3xl font-bold text-[#111111] tracking-tight mt-0.5">
                    Custom Packs &amp; Y2K Apparel
                  </h2>
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-[#86867F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search packs, hoodies..."
                    aria-label="Search products"
                    className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-white border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:border-[#2B4BFF] outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Interactive Category Filter Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-7 -mx-4 px-4 md:mx-0 md:px-0">
                {PRODUCT_CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`min-h-[40px] px-4 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#5C5C57] border-[#DCDCD7] hover:border-[#111111] hover:text-[#111111]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {loadingCatalog && liveProducts.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="space-y-3">
                      <div className="aspect-[4/3] bg-[#EAEAE6] rounded-2xl animate-pulse" />
                      <div className="h-4 w-2/3 bg-[#EAEAE6] rounded animate-pulse" />
                      <div className="h-4 w-1/3 bg-[#EAEAE6] rounded animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white border border-[#E1E1DC] rounded-2xl p-12 text-center">
                  <p className="font-display text-base font-semibold text-[#111111]">
                    No products match your filter
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchTerm('');
                    }}
                    className="mt-4 min-h-[40px] px-4 bg-[#111111] text-white text-xs font-medium rounded-xl"
                  >
                    Show All Drops
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setSelectedProduct}
                      onQuickAdd={handleQuickAdd}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Studio Craftsmanship / Bio-Link Info Section */}
            <section className="max-w-7xl mx-auto px-4 md:px-8 pb-16">
              <div className="bg-white border border-[#E1E1DC] rounded-3xl p-6 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8">
                  <p className="font-khmer text-xs text-[#5C5C57]">
                    របៀបបញ្ជាទិញ · Fast TikTok Bio Ordering
                  </p>
                  <h2 className="font-display text-2xl md:text-3xl font-bold text-[#111111] mt-1 tracking-tight text-balance">
                    Pick your piece, attach your ABA slip, and track it straight to your door.
                  </h2>
                  <p className="text-sm text-[#5C5C57] mt-2.5 leading-relaxed max-w-[60ch]">
                    Every canvas pack is inspected, custom-stitched per your note, and packed in Sa'ang, Kandal (ស្រុកស្អាង ខេត្តកណ្តាល). Cash on Delivery is also available across Cambodia.
                  </p>
                </div>
                <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('checkout')}
                    className="min-h-[46px] px-5 bg-[#2B4BFF] text-white text-sm font-medium rounded-xl hover:bg-[#1E38D6] transition-colors whitespace-nowrap"
                  >
                    Go to Checkout ({cartCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('track')}
                    className="min-h-[46px] px-5 border border-[#DCDCD7] text-[#111111] text-sm font-medium rounded-xl hover:border-[#111111] transition-colors whitespace-nowrap"
                  >
                    Check Order Status
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'checkout' && (
          <CheckoutView
            items={cart}
            settings={settings}
            onBackToShop={() => navigate('shop')}
            onOrderSuccess={handleOrderSuccess}
            onTrackOrder={handleTrackOrder}
          />
        )}

        {activeView === 'track' && (
          <TrackOrderView
            initialOrderId={trackInitialId}
            recentOrderIds={recentOrderIds}
            settings={settings}
          />
        )}

        {activeView === 'admin' && (
          <AdminView
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            liveProducts={liveProducts}
            hasSeededProducts={liveProducts.length > 0}
            settings={settings}
            onRefreshStore={loadStorefront}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#E1E1DC] bg-[#F6F6F3]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5C57]">
          <div>
            <p className="font-display text-sm font-bold text-[#111111]">
              {settings.shopName}{' '}
              <span className="font-khmer font-normal text-[#5C5C57]">
                {settings.shopKhmerName}
              </span>
            </p>
            <p className="mt-1">
              Telegram <span className="font-mono text-[#111111]">{settings.telegramHandle}</span>
              {settings.phone ? ` · ${settings.phone}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate('shop')} className="hover:text-[#111111]">
              Shop
            </button>
            <button type="button" onClick={() => navigate('checkout')} className="hover:text-[#111111]">
              Checkout
            </button>
            <button type="button" onClick={() => navigate('track')} className="hover:text-[#111111]">
              Track Order
            </button>
          </div>
        </div>
      </footer>

      {/* Product Detail Sheet / Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Shopping Bag Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
      />

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#111111] text-white text-xs font-medium rounded-xl shadow-lg inline-flex items-center gap-2 whitespace-nowrap animate-sheet"
        >
          <Check className="w-3.5 h-3.5 text-[#7C93FF]" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreApp />
    </ErrorBoundary>
  );
}
