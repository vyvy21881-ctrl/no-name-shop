import { useEffect, useState, type FormEvent } from 'react';
import {
  Box,
  Check,
  Clock,
  CreditCard,
  Loader2,
  PackageCheck,
  Search,
  Truck,
} from 'lucide-react';
import { formatMoney, formatTimestamp } from '../lib/catalog';
import { fetchOrderTracking } from '../lib/storeService';
import {
  ORDER_STATUSES,
  type OrderStatus,
  type OrderTracking,
  type StoreSettings,
} from '../types/shop';

interface TrackOrderViewProps {
  initialOrderId: string;
  recentOrderIds: string[];
  settings: StoreSettings;
}

const STEP_META: Record<OrderStatus, { label: string; desc: string; icon: typeof Clock }> = {
  Pending: {
    label: 'Pending',
    desc: 'Order received and queued for review.',
    icon: Clock,
  },
  Paid: {
    label: 'Paid',
    desc: 'Payment verified or COD confirmed.',
    icon: CreditCard,
  },
  Packed: {
    label: 'Packed',
    desc: 'Custom stitch complete and packed.',
    icon: Box,
  },
  Shipped: {
    label: 'Shipped',
    desc: 'Handed off to rider or courier.',
    icon: Truck,
  },
  Delivered: {
    label: 'Delivered',
    desc: 'Parcel delivered to customer.',
    icon: PackageCheck,
  },
};

export function TrackOrderView({ initialOrderId, recentOrderIds, settings }: TrackOrderViewProps) {
  const [queryId, setQueryId] = useState(initialOrderId || '');
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchedId, setSearchedId] = useState('');

  const runLookup = async (idToFind: string) => {
    const clean = idToFind.trim().toUpperCase();
    if (!clean) {
      setError('Enter your Order ID (for example, ORD-1001).');
      return;
    }
    setError('');
    setLoading(true);
    setSearchedId(clean);
    try {
      const result = await fetchOrderTracking(clean);
      setTracking(result);
      if (!result) {
        setError(`No order found with ID "${clean}". Check the ID and try again.`);
      }
    } catch (err) {
      setTracking(null);
      setError(err instanceof Error ? err.message : 'Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId) {
      setQueryId(initialOrderId);
      void runLookup(initialOrderId);
    }
  }, [initialOrderId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(queryId);
  };

  const activeIndex = tracking ? ORDER_STATUSES.indexOf(tracking.status) : -1;

  const quickChips = Array.from(new Set([...recentOrderIds, 'ORD-1001', 'ORD-1002'])).slice(0, 5);

  return (
    <section className="max-w-3xl mx-auto px-4 md:px-8 py-8 md:py-14">
      <div className="mb-8">
        <p className="font-khmer text-xs text-[#5C5C57]">តាមដានការបញ្ជាទិញ · Order Tracking</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#111111] tracking-tight mt-1 text-balance">
          Track your order
        </h1>
        <p className="text-sm text-[#5C5C57] mt-2 leading-relaxed">
          Enter your Order ID to check real-time fulfillment progress from Pending to Delivered.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E1E1DC] rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#86867F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="Enter Order ID (e.g. ORD-1001)"
            aria-label="Order ID"
            className="w-full min-h-[48px] pl-10 pr-4 font-mono text-sm uppercase bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] placeholder:font-sans placeholder:normal-case focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] px-6 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Check Status
        </button>
      </form>

      {/* Quick ID buttons */}
      {quickChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <span className="text-xs text-[#5C5C57]">Try ID:</span>
          {quickChips.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setQueryId(id);
                void runLookup(id);
              }}
              className="min-h-[34px] px-3 font-mono text-xs bg-white border border-[#DCDCD7] hover:border-[#111111] rounded-lg text-[#111111] transition-colors whitespace-nowrap"
            >
              {id}
            </button>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="mt-6 p-4 bg-white border border-[#E1E1DC] rounded-2xl text-sm text-[#5C5C57]">
          <p className="font-medium text-[#111111]">Order not found</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {/* Tracking Result Card */}
      {tracking && (
        <div className="mt-6 bg-white border border-[#E1E1DC] rounded-3xl p-6 md:p-8 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#EFEFEC]">
            <div>
              <p className="text-xs text-[#5C5C57]">Order Reference</p>
              <h2 className="font-mono text-2xl font-bold text-[#111111] tracking-tight mt-0.5">
                {tracking.orderId}
              </h2>
              <p className="text-xs text-[#5C5C57] mt-1">
                Updated {formatTimestamp(tracking.updatedAt)} · {tracking.paymentMethod === 'ABA_KHQR' ? 'ABA / KHQR' : 'Cash on Delivery'}
                {tracking.hasPaymentSlip ? ' · Slip uploaded' : ''}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#5C5C57]">Current Status</p>
              <p className="font-display text-xl font-bold text-[#2B4BFF] mt-0.5">
                {tracking.status}
              </p>
              <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums mt-1">
                {formatMoney(tracking.total)} · {tracking.itemCount} item{tracking.itemCount > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* 5-Stage Progress Pipeline */}
          <div>
            {/* Desktop horizontal stepper */}
            <div className="hidden sm:grid grid-cols-5 gap-2">
              {ORDER_STATUSES.map((status, index) => {
                const Icon = STEP_META[status].icon;
                const completed = index < activeIndex;
                const current = index === activeIndex;
                return (
                  <div key={status} className="relative flex flex-col items-center text-center">
                    {index > 0 && (
                      <div
                        aria-hidden="true"
                        className={`absolute top-5 -left-1/2 w-full h-[2px] ${
                          index <= activeIndex ? 'bg-[#2B4BFF]' : 'bg-[#E1E1DC]'
                        }`}
                      />
                    )}
                    <div
                      className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                        current
                          ? 'bg-[#2B4BFF] border-[#2B4BFF] text-white'
                          : completed
                            ? 'bg-[#111111] border-[#111111] text-white'
                            : 'bg-[#F6F6F3] border-[#DCDCD7] text-[#86867F]'
                      }`}
                    >
                      {completed ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <p
                      className={`text-xs mt-2.5 font-medium ${
                        current
                          ? 'text-[#2B4BFF] font-semibold'
                          : completed
                            ? 'text-[#111111]'
                            : 'text-[#86867F]'
                      }`}
                    >
                      {STEP_META[status].label}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Mobile vertical stepper */}
            <div className="sm:hidden space-y-3">
              {ORDER_STATUSES.map((status, index) => {
                const Icon = STEP_META[status].icon;
                const completed = index < activeIndex;
                const current = index === activeIndex;
                return (
                  <div key={status} className="flex items-start gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 ${
                        current
                          ? 'bg-[#2B4BFF] border-[#2B4BFF] text-white'
                          : completed
                            ? 'bg-[#111111] border-[#111111] text-white'
                            : 'bg-[#F6F6F3] border-[#DCDCD7] text-[#86867F]'
                      }`}
                    >
                      {completed ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="pt-0.5 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          current
                            ? 'text-[#2B4BFF] font-semibold'
                            : completed
                              ? 'text-[#111111]'
                              : 'text-[#86867F]'
                        }`}
                      >
                        {STEP_META[status].label}
                      </p>
                      <p className="text-xs text-[#5C5C57]">{STEP_META[status].desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 bg-[#F6F6F3] border border-[#EFEFEC] rounded-2xl space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#5C5C57] shrink-0">Order Items</span>
              <span className="text-[#111111] text-right">{tracking.itemSummary}</span>
            </div>
            {tracking.statusNote && (
              <div className="flex justify-between gap-4 pt-2 border-t border-[#E6E6E1]">
                <span className="text-[#5C5C57] shrink-0">Studio Update</span>
                <span className="text-[#111111] font-medium text-right">{tracking.statusNote}</span>
              </div>
            )}
          </div>

          <p className="text-xs text-[#5C5C57] text-center">
            Personal address and phone details are kept private. Questions? Contact{' '}
            <span className="font-mono text-[#111111]">{settings.telegramHandle}</span>.
          </p>
        </div>
      )}

      {!tracking && !loading && !error && !searchedId && (
        <div className="mt-8 py-10 text-center border border-dashed border-[#D4D4CE] rounded-2xl">
          <p className="text-sm font-medium text-[#111111]">Ready to look up your parcel</p>
          <p className="text-xs text-[#5C5C57] mt-1">
            Order statuses flow from Pending → Paid → Packed → Shipped → Delivered.
          </p>
        </div>
      )}
    </section>
  );
}
