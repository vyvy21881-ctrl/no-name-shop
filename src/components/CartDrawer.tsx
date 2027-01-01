import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatMoney } from '../lib/catalog';
import type { CartItem, StoreSettings } from '../types/shop';
import { ProductMedia } from './ProductMedia';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const qualifiesFree = subtotal >= settings.freeDeliveryThreshold && subtotal > 0;
  const remaining = Math.max(0, settings.freeDeliveryThreshold - subtotal);
  const deliveryFee = items.length === 0 ? 0 : qualifiesFree ? 0 : settings.deliveryFee;
  const total = subtotal + deliveryFee;
  const progress = Math.min(100, (subtotal / Math.max(1, settings.freeDeliveryThreshold)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="animate-drawer w-full max-w-md h-full bg-white flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E1E1DC] flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-lg font-bold text-[#111111]">Your Bag</h2>
            <span className="font-mono text-xs text-[#5C5C57] tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="w-10 h-10 rounded-xl hover:bg-[#EFEFEC] flex items-center justify-center text-[#111111]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery meter */}
        {items.length > 0 && settings.freeDeliveryThreshold > 0 && (
          <div className="px-5 py-3 bg-[#F6F6F3] border-b border-[#E1E1DC]">
            <p className="text-xs text-[#5C5C57]">
              {qualifiesFree ? (
                <span className="text-[#111111] font-medium">Free delivery unlocked.</span>
              ) : (
                <>
                  Add <span className="font-mono font-semibold text-[#111111]">{formatMoney(remaining)}</span> more for free delivery.
                </>
              )}
            </p>
            <div className="h-1 bg-[#E1E1DC] rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-[#2B4BFF] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#EFEFEC]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-[#EFEFEC] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#5C5C57]" />
              </div>
              <p className="font-display text-base font-semibold text-[#111111]">Your bag is empty</p>
              <p className="text-sm text-[#5C5C57] mt-1 max-w-[26ch]">
                Pick a custom canvas backpack or Y2K apparel piece to get started.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.key} className="py-4 first:pt-0 flex gap-3.5">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EFEFEC] border border-[#E6E6E1] shrink-0">
                  <ProductMedia imageUrl={item.imageUrl} alt={item.name} title={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111111] truncate">{item.name}</h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1 text-[#86867F] hover:text-[#111111] shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#5C5C57] mt-0.5 truncate">
                    {item.color} · {item.size}
                  </p>
                  {item.customNote && (
                    <p className="text-xs text-[#2B4BFF] mt-0.5 truncate">Note: {item.customNote}</p>
                  )}
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#DCDCD7] rounded-lg bg-[#F6F6F3]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => onUpdateQty(item.key, -1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => onUpdateQty(item.key, 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#111111] tabular-nums">
                      {formatMoney(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary footer */}
        {items.length > 0 && (
          <div className="px-5 py-5 pb-safe border-t border-[#E1E1DC] bg-[#F6F6F3] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C5C57]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#111111]">{formatMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C5C57]">
                <span>Delivery</span>
                <span className="font-mono tabular-nums text-[#111111]">
                  {deliveryFee === 0 ? 'Free' : formatMoney(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#111111] pt-2 border-t border-[#E1E1DC]">
                <span>Total</span>
                <span className="font-mono tabular-nums text-base">{formatMoney(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full min-h-[48px] px-5 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
