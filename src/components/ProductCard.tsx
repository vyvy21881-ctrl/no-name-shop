import { Plus } from 'lucide-react';
import { formatMoney, getColorHex } from '../lib/catalog';
import type { Product } from '../types/shop';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORY_LABEL: Record<Product['category'], string> = {
  backpack: 'Backpack',
  bag: 'Crossbody Bag',
  hoodie: 'Hoodie',
  tee: 'Tee',
  accessory: 'Custom Kit',
};

export function ProductCard({ product, onSelect, onQuickAdd }: ProductCardProps) {
  return (
    <article className="group flex flex-col h-full">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full bg-[#EFEFEC] rounded-2xl overflow-hidden text-left border border-[#E6E6E1] focus-visible:outline-[#2B4BFF] transition-transform duration-200 ease-out group-hover:-translate-y-0.5"
        aria-label={`View ${product.name}`}
      >
        <ProductMedia
          imageUrl={product.imageUrl}
          alt={product.name}
          title={product.name}
          subtitle={product.khmerName}
          className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />

        {!product.inStock && (
          <span className="absolute top-3 left-3 bg-[#111111]/90 text-white text-[11px] font-medium px-2.5 py-1 rounded-md">
            Sold Out
          </span>
        )}
      </button>

      <div className="pt-3.5 flex flex-col flex-1">
        {/* Clean unboxed metadata with typographic separator */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C5C57]">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span>{CATEGORY_LABEL[product.category]}</span>
            {product.tag && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#111111] font-medium truncate">{product.tag}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0" aria-label={`${product.colors.length} colors`}>
            {product.colors.slice(0, 3).map((color) => (
              <span
                key={color}
                title={color}
                className="w-2.5 h-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: getColorHex(color) }}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left mt-1.5 group-hover:text-[#2B4BFF] transition-colors"
        >
          <h3 className="font-display text-base font-semibold text-[#111111] leading-snug group-hover:text-[#2B4BFF] transition-colors">
            {product.name}
          </h3>
          {product.khmerName && (
            <p className="font-khmer text-xs text-[#5C5C57] mt-0.5 truncate">{product.khmerName}</p>
          )}
        </button>

        <div className="mt-auto pt-3 flex items-center justify-between gap-3">
          <span className="font-mono text-[15px] font-semibold text-[#111111] tabular-nums">
            {formatMoney(product.price)}
          </span>
          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => onQuickAdd(product)}
            className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-[#D4D4CE] bg-white text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
