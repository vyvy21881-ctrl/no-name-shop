import { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { formatMoney, getColorHex } from '../lib/catalog';
import type { Product } from '../types/shop';
import { ProductMedia } from './ProductMedia';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (payload: {
    product: Product;
    color: string;
    size: string;
    quantity: number;
    customNote?: string;
  }) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors[0] ?? 'Washed Black');
      setSelectedSize(product.sizes[0] ?? 'One Size');
      setQuantity(1);
      setCustomNote('');
      setJustAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isCustomizable = product.category === 'backpack' || product.category === 'bag' || product.category === 'accessory';

  const handleSubmit = () => {
    onAddToCart({
      product,
      color: selectedColor,
      size: selectedSize,
      quantity,
      customNote: customNote.trim() || undefined,
    });
    setJustAdded(true);
    window.setTimeout(() => {
      setJustAdded(false);
      onClose();
    }, 380);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="animate-sheet w-full md:max-w-4xl max-h-[92vh] bg-white rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col md:grid md:grid-cols-12 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 bg-[#D4D4CE] rounded-full" aria-hidden="true" />
        </div>

        {/* Left: Product Gallery */}
        <div className="relative md:col-span-7 bg-[#EFEFEC] aspect-[4/3] md:aspect-auto md:min-h-[460px] overflow-hidden shrink-0">
          <ProductMedia
            imageUrl={product.imageUrl}
            alt={product.name}
            title={product.name}
            subtitle={product.khmerName}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="md:hidden absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-[#111111] flex items-center justify-center shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="md:col-span-5 flex flex-col max-h-[60vh] md:max-h-[92vh] overflow-y-auto p-5 md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#5C5C57]">
                {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
                {product.tag ? ` · ${product.tag}` : ''}
                {product.inStock ? ' · In Stock' : ' · Sold Out'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#111111] mt-1 leading-tight">
                {product.name}
              </h2>
              {product.khmerName && (
                <p className="font-khmer text-sm text-[#5C5C57] mt-0.5">{product.khmerName}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="hidden md:flex w-10 h-10 rounded-xl hover:bg-[#EFEFEC] text-[#5C5C57] hover:text-[#111111] items-center justify-center transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="font-mono text-xl font-semibold text-[#111111] tabular-nums mt-4">
            {formatMoney(product.price)}
          </p>

          <p className="text-sm text-[#5C5C57] leading-relaxed mt-3">{product.description}</p>

          <div className="mt-6 space-y-5">
            {/* Color Options */}
            <div>
              <p className="text-xs font-medium text-[#111111] mb-2">
                Color <span className="text-[#5C5C57] font-normal">· {selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => {
                  const active = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`min-h-[40px] px-3 inline-flex items-center gap-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#DCDCD7] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: getColorHex(color) }}
                      />
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Options */}
            <div>
              <p className="text-xs font-medium text-[#111111] mb-2">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[40px] px-3.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#2B4BFF] bg-[#2B4BFF] text-white'
                          : 'border-[#DCDCD7] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Customization Note */}
            {isCustomizable && (
              <div>
                <label
                  htmlFor="custom-stitch-note"
                  className="block text-xs font-medium text-[#111111] mb-1.5"
                >
                  Custom Stitch / Patch Note <span className="text-[#5C5C57] font-normal">(optional)</span>
                </label>
                <input
                  id="custom-stitch-note"
                  type="text"
                  maxLength={80}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g. Initials 'NN' or front pocket patch"
                  className="w-full min-h-[42px] px-3.5 text-sm bg-[#F6F6F3] border border-[#DCDCD7] rounded-xl text-[#111111] placeholder:text-[#86867F] focus:bg-white focus:border-[#2B4BFF] outline-none transition-colors"
                />
              </div>
            )}
          </div>

          {/* Quantity + Primary Add CTA */}
          <div className="mt-7 pt-5 border-t border-[#EFEFEC] flex items-center gap-3">
            <div className="inline-flex items-center border border-[#DCDCD7] rounded-xl bg-[#F6F6F3] shrink-0">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-11 flex items-center justify-center text-[#111111] hover:text-[#2B4BFF]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="w-10 h-11 flex items-center justify-center text-[#111111] hover:text-[#2B4BFF]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={handleSubmit}
              className="flex-1 min-h-[44px] px-5 bg-[#111111] text-white text-sm font-medium rounded-xl hover:bg-[#2B4BFF] disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  Added to Bag
                </>
              ) : (
                <>
                  Add to Bag · <span className="font-mono tabular-nums">{formatMoney(product.price * quantity)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
