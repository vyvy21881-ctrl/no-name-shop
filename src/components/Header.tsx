import { PackageCheck, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import type { AppView } from '../types/shop';

interface HeaderProps {
  activeView: AppView;
  cartCount: number;
  onNavigate: (view: AppView) => void;
  onOpenCart: () => void;
}

export function Header({ activeView, cartCount, onNavigate, onOpenCart }: HeaderProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'shop', label: 'Shop' },
    { id: 'checkout', label: 'Checkout' },
    { id: 'track', label: 'Track Order' },
    { id: 'admin', label: 'Admin' },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#F6F6F3]/90 backdrop-blur-md border-b border-[#E1E1DC]">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="font-display text-base md:text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap shrink-0 min-h-[44px] flex items-center hover:text-[#2B4BFF] transition-colors"
          >
            No Name Shop
          </button>

          {/* Zone 2: Clean single-line text nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5C57]" aria-label="Primary">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#111111] font-semibold'
                      : 'text-[#5C5C57] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#2B4BFF]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={onOpenCart}
            className="min-h-[40px] px-4 inline-flex items-center gap-2 bg-[#111111] text-white text-xs md:text-sm font-medium rounded-xl hover:bg-[#2B4BFF] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            aria-label={`Open shopping bag with ${cartCount} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>
        </div>
      </header>

      {/* Mobile thumb-zone bottom navigation bar (<= 64px height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E1E1DC] pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
              activeView === 'shop' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
            }`}
          >
            <Store className="w-[18px] h-[18px]" strokeWidth={activeView === 'shop' ? 2.4 : 1.8} />
            <span className="text-[11px] font-medium leading-none">Shop</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('checkout')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
              activeView === 'checkout' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
            }`}
          >
            <ShoppingBag
              className="w-[18px] h-[18px]"
              strokeWidth={activeView === 'checkout' ? 2.4 : 1.8}
            />
            <span className="text-[11px] font-medium leading-none">
              Bag{cartCount > 0 ? ` (${cartCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('track')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
              activeView === 'track' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
            }`}
          >
            <PackageCheck
              className="w-[18px] h-[18px]"
              strokeWidth={activeView === 'track' ? 2.4 : 1.8}
            />
            <span className="text-[11px] font-medium leading-none">Track</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
              activeView === 'admin' ? 'text-[#2B4BFF]' : 'text-[#5C5C57]'
            }`}
          >
            <ShieldCheck
              className="w-[18px] h-[18px]"
              strokeWidth={activeView === 'admin' ? 2.4 : 1.8}
            />
            <span className="text-[11px] font-medium leading-none">Admin</span>
          </button>
        </div>
      </nav>
    </>
  );
}
