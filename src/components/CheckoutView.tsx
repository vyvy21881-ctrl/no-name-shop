import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  CreditCard,
  Image as ImageIcon,
  Loader2,
  PackageCheck,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { compressImageToDataUrl, formatMoney } from '../lib/catalog';
import { createOrderAtomic } from '../lib/storeService';
import type { CartItem, OrderTracking, PaymentMethod, StoreSettings } from '../types/shop';
import { KhqrPlaceholder } from './KhqrPlaceholder';
import { ProductMedia } from './ProductMedia';

interface CheckoutViewProps {
  items: CartItem[];
  settings: StoreSettings;
  onBackToShop: () => void;
  onOrderSuccess: (order: OrderTracking) => void;
  onTrackOrder: (orderId: string) => void;
}

interface UploadedSlip {
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
}

export function CheckoutView({
  items,
  settings,
  onBackToShop,
  onOrderSuccess,
  onTrackOrder,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ABA_KHQR');
  const [paymentRef, setPaymentRef] = useState('');
  const [slip, setSlip] = useState<UploadedSlip | null>(null);
  const [slipError, setSlipError] = useState('');
  const [processingSlip, setProcessingSlip] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmed, setConfirmed] = useState<OrderTracking | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const qualifiesFree = subtotal >= settings.freeDeliveryThreshold && subtotal > 0;
  const deliveryFee = items.length === 0 ? 0 : qualifiesFree ? 0 : settings.deliveryFee;
  const total = subtotal + deliveryFee;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSlipError('');
    if (!file.type.startsWith('image/')) {
      setSlipError('Please upload an image screenshot (JPG, PNG, or WebP).');
      return;
    }
    setProcessingSlip(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setSlip({
        fileName: file.name,
        mimeType: compressed.mimeType,
        dataUrl: compressed.dataUrl,
      });
    } catch (err) {
      setSlipError(err instanceof Error ? err.message : 'Could not process screenshot.');
    } finally {
      setProcessingSlip(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError('Your bag is empty. Add at least one item before checking out.');
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (contact.trim().length < 4) {
      setFormError('Please enter your phone number or Telegram handle.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrderAtomic({
        customerName: customerName.trim(),
        contact: contact.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        paymentMethod,
        paymentRef: paymentMethod === 'ABA_KHQR' ? paymentRef.trim() || undefined : undefined,
        slip: paymentMethod === 'ABA_KHQR' ? slip : null,
        subtotal,
        deliveryFee,
        total,
        items: items.map((i) => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          color: i.color,
          size: i.size,
          quantity: i.quantity,
          customNote: i.customNote,
        })),
      });
      setConfirmed(result);
      onOrderSuccess(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      let msg = 'Could not place your order. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed?.error) msg = parsed.error;
        } catch {
          msg = err.message;
        }
      }
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderId = async () => {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(confirmed.orderId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setCopiedId(false);
    }
  };

  if (confirmed) {
    return (
      <section className="max-w-xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <div className="bg-white border border-[#E1E1DC] rounded-3xl p-6 md:p-10 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#2B4BFF]/10 text-[#2B4BFF] flex items-center justify-center mb-5">
            <PackageCheck className="w-7 h-7" />
          </div>
          <p className="text-xs font-medium text-[#5C5C57]">Order Placed · {confirmed.status}</p>
          <h1 className="font-display text-3xl font-bold text-[#111111] mt-1.5 text-balance">
            Thank you for ordering
          </h1>
          <p className="text-sm text-[#5C5C57] mt-2 leading-relaxed">
            Save your Order ID below to check live progress from Pending to Delivered anytime.
          </p>

          <div className="mt-6 p-4 bg-[#F6F6F3] border border-[#E1E1DC] rounded-2xl flex items-center justify-between gap-3">
            <div className="text-left min-w-0">
              <p className="text-[11px] text-[#5C5C57]">Your Order ID</p>
              <p className="font-mono text-xl font-semibold text-[#111111] tracking-wide truncate">
                {confirmed.orderId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyOrderId}
              className="min-h-[42px] px-3.5 bg-white border border-[#DCDCD7] rounded-xl text-xs font-medium text-[#111111] inline-flex items-center gap-1.5 hover:border-[#111111] shrink-0"
            >
              {copiedId ? <Check className="w-4 h-4 text-[#2B4BFF]" /> : <Copy className="w-4 h-4" />}
              {copiedId ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          <div className="mt-5 text-left text-sm space-y-2 py-4 border-y border-[#EFEFEC]">
            <div className="flex justify-between gap-3">
              <span className="text-[#5C5C57]">Items</span>
              <span className="text-[#111111] text-right truncate">{confirmed.itemSummary}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#5C5C57]">Payment</span>
              <span className="text-[#111111]">
                {confirmed.paymentMethod === 'ABA_KHQR'
                  ? confirmed.hasPaymentSlip
                    ? 'ABA / KHQR (Slip uploaded)'
                    : 'ABA / KHQR'
                  : 'Cash on Delivery'}
              </span>
            </div>
            <div className="flex justify-between gap-3 font-semibold">
              <span className="text-[#111111]">Total</span>
              <span className="font-mono tabular-nums text-[#111111]">
                {formatMoney(confirmed.total)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onTrackOrder(confirmed.orderId)}
              className="flex-1 min-h-[48px] px-5 bg-[#2B4BFF] text-white text-sm font-medium rounded-xl hover:bg-[#1E38D6] transition-colors"
            >
              Track This Order
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="flex-1 min-h-[48px] px-5 bg-white border border-[#DCDCD7] text-[#111111] text-sm font-medium rounded-xl hover:border-[#111111] transition-colors"
            >
              Back to Shop
            </button>
          </div>

          <p className="text-xs text-[#5C5C57] mt-5">
            Need help? Message us on Telegram at{' '}
            <span className="font-mono text-[#111111]">{settings.telegramHandle}</span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10">
      <button
        type="button"
        onClick={onBackToShop}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C5C57] hover:text-[#111111] min-h-[40px] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Shop
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-8">
        <div>
          <p className="font-khmer text-xs text-[#5C5C57]">ការទូទាត់ប្រាក់ · Checkout</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#111111] tracking-tight mt-1">
            Complete your order
          </h1>
        </div>
        <p className="text-xs text-[#5C5C57]">
          No account needed · Instant Order ID tracking
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E1E1DC] rounded-3xl p-10 text-center max-w-lg mx-auto">
          <p className="font-display text-xl font-semibold text-[#111111]">Your bag is empty</p>
          <p className="text-sm text-[#5C5C57] mt-2">
            Add custom backpacks or Y2K apparel from the catalog before proceeding to checkout.
          </p>
          <button
            type="button"
            onClick={onBackToShop}
            className="mt-6 min-h-[46px] px-6 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] transition-colors"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Customer details + Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Delivery Details */}
            <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5 md:p-7 space-y-4">
              <div className="pb-3 border-b border-[#EFEFEC]">
                <h2 className="font-display text-lg font-bold text-[#111111]">
                  01. Delivery Details
                </h2>
                <p className="text-xs text-[#5C5C57] mt-0.5">
                  We will confirm delivery timing via phone or Telegram.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Sokha Dara"
                    className="w-full min-h-[46px] px-3.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-contact" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Phone or Telegram Handle
                  </label>
                  <input
                    id="checkout-contact"
                    type="text"
                    required
                    maxLength={80}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="012 345 678 or @username"
                    className="w-full min-h-[46px] px-3.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Delivery Address
                </label>
                <textarea
                  id="checkout-address"
                  required
                  rows={2}
                  maxLength={280}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Street, Commune / District, Province (e.g. Sa'ang, Kandal)"
                  className="w-full px-3.5 py-3 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors resize-none"
                />
              </div>

              <div>
                <label htmlFor="checkout-notes" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Order Note <span className="text-[#5C5C57] font-normal">(optional)</span>
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  maxLength={280}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Drop-off landmark, custom embroidery request, preferred time..."
                  className="w-full min-h-[44px] px-3.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
                />
              </div>
            </div>

            {/* Step 2: Payment Method */}
            <div className="bg-white border border-[#E1E1DC] rounded-2xl p-5 md:p-7 space-y-5">
              <div className="pb-3 border-b border-[#EFEFEC]">
                <h2 className="font-display text-lg font-bold text-[#111111]">
                  02. Payment Method
                </h2>
                <p className="text-xs text-[#5C5C57] mt-0.5">
                  Scan ABA / KHQR and attach your payment slip, or choose Cash on Delivery.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('ABA_KHQR')}
                  className={`min-h-[64px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center gap-3 ${
                    paymentMethod === 'ABA_KHQR'
                      ? 'border-[#2B4BFF] bg-[#2B4BFF]/[0.05] text-[#111111]'
                      : 'border-[#DCDCD7] bg-white text-[#5C5C57] hover:border-[#111111]'
                  }`}
                >
                  <CreditCard
                    className={`w-5 h-5 shrink-0 ${
                      paymentMethod === 'ABA_KHQR' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">ABA / KHQR</p>
                    <p className="text-xs text-[#5C5C57]">Scan &amp; upload slip</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`min-h-[64px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center gap-3 ${
                    paymentMethod === 'COD'
                      ? 'border-[#2B4BFF] bg-[#2B4BFF]/[0.05] text-[#111111]'
                      : 'border-[#DCDCD7] bg-white text-[#5C5C57] hover:border-[#111111]'
                  }`}
                >
                  <Truck
                    className={`w-5 h-5 shrink-0 ${
                      paymentMethod === 'COD' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">Cash on Delivery</p>
                    <p className="text-xs text-[#5C5C57]">Pay when parcel arrives</p>
                  </div>
                </button>
              </div>

              {paymentMethod === 'ABA_KHQR' ? (
                <div className="space-y-5 pt-2">
                  <KhqrPlaceholder
                    accountName={settings.abaAccountName}
                    accountNumber={settings.abaAccountNumber}
                    amount={total}
                  />

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="payment-ref" className="block text-xs font-medium text-[#111111] mb-1.5">
                        Transfer Reference <span className="text-[#5C5C57] font-normal">(optional)</span>
                      </label>
                      <input
                        id="payment-ref"
                        type="text"
                        maxLength={64}
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="Last 4 digits or ABA transfer note"
                        className="w-full min-h-[44px] px-3.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-medium text-[#111111] mb-1.5">
                        Upload Payment Screenshot / Slip
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      {slip ? (
                        <div className="p-3 bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl flex items-center gap-3.5">
                          <img
                            src={slip.dataUrl}
                            alt="Uploaded payment slip preview"
                            className="w-16 h-16 object-cover rounded-lg border border-[#DCDCD7] bg-white shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#111111] truncate">
                              {slip.fileName}
                            </p>
                            <p className="text-xs text-[#2B4BFF] inline-flex items-center gap-1 mt-0.5">
                              <ImageIcon className="w-3.5 h-3.5" />
                              Slip attached &amp; ready
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSlip(null)}
                            aria-label="Remove payment slip"
                            className="w-10 h-10 rounded-lg hover:bg-[#E1E1DC] flex items-center justify-center text-[#5C5C57] shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={processingSlip}
                          className="w-full min-h-[104px] px-4 py-5 border border-dashed border-[#BFC0B9] hover:border-[#2B4BFF] bg-[#F6F6F3] hover:bg-[#2B4BFF]/[0.03] rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
                        >
                          {processingSlip ? (
                            <Loader2 className="w-5 h-5 text-[#2B4BFF] animate-spin" />
                          ) : (
                            <Upload className="w-5 h-5 text-[#111111]" />
                          )}
                          <span className="text-sm font-medium text-[#111111]">
                            {processingSlip ? 'Optimizing screenshot...' : 'Tap to upload transfer slip'}
                          </span>
                          <span className="text-xs text-[#5C5C57]">
                            JPG, PNG, or WebP screenshot from your banking app
                          </span>
                        </button>
                      )}

                      {slipError && (
                        <p className="text-xs text-[#C62828] mt-1.5">{slipError}</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#F6F6F3] border border-[#E1E1DC] rounded-xl text-sm text-[#5C5C57] leading-relaxed">
                  Pay <span className="font-mono font-semibold text-[#111111]">{formatMoney(total)}</span> in cash when our rider delivers your parcel. We will message your Telegram or phone number before dispatch.
                </div>
              )}
            </div>
          </div>

          {/* Right column: Sticky Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E1E1DC] rounded-2xl p-5 md:p-7 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#111111]">Order Summary</h2>

            <div className="divide-y divide-[#EFEFEC] max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="py-3 first:pt-0 flex gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EFEFEC] border border-[#E6E6E1] shrink-0">
                    <ProductMedia imageUrl={item.imageUrl} alt={item.name} title={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#111111] truncate">{item.name}</p>
                      <span className="font-mono text-sm font-medium text-[#111111] tabular-nums shrink-0">
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5C57] mt-0.5 truncate">
                      {item.color} · {item.size} · Qty {item.quantity}
                    </p>
                    {item.customNote && (
                      <p className="text-xs text-[#2B4BFF] mt-0.5 truncate">
                        Custom: {item.customNote}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#E1E1DC] text-sm">
              <div className="flex justify-between text-[#5C5C57]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#111111]">
                  {formatMoney(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C5C57]">
                <span>Delivery</span>
                <span className="font-mono tabular-nums text-[#111111]">
                  {deliveryFee === 0 ? 'Free' : formatMoney(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[#111111] text-base pt-2.5 border-t border-[#EFEFEC]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatMoney(total)}</span>
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-[#FEECEB] border border-[#F5C2C0] rounded-xl text-xs text-[#B3261E]">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || processingSlip}
              className="w-full min-h-[50px] px-5 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] disabled:opacity-50 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Placing Order...
                </>
              ) : (
                <>
                  Place Order · <span className="font-mono tabular-nums">{formatMoney(total)}</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-[#5C5C57] text-center">
              Your private contact details are visible only to the shop admin.
            </p>
          </aside>
        </form>
      )}
    </section>
  );
}
