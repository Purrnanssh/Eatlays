import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
import { lockScroll } from '../../utils/scrollLock';
import { VegMark, SaveHeart } from '../common/CardBits';
import {
  PACKSHOT_FALLBACK,
  cleanProductTitle,
  formatRupeeClean,
  getProductPricing,
} from '../../utils/minutemanCatalogMeta';

const ProductDetailModal = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onUpdateQty,
  inCartQty = 0,
  isSaved = false,
  onToggleSave,
  similarProducts = [],
  onSelectProduct,
}) => {
  const [qtySelection, setQtySelection] = useState({ id: product?._id || null, qty: 1 });
  const quantity = qtySelection.id === (product?._id || null) ? qtySelection.qty : 1;
  const setQuantity = (updater) => {
    const prodId = product?._id || null;
    setQtySelection((prev) => {
      const current = prev.id === prodId ? prev.qty : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { id: prodId, qty: next };
    });
  };

  // Body scroll lock & Escape dismissal
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    const unlock = lockScroll();
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const availableStock = product.availableStock !== undefined ? product.availableStock : 0;
  const isOutOfStock = availableStock <= 0;
  const maxAddable = Math.max(1, availableStock - inCartQty);

  const pricing = getProductPricing(product);
  const title = cleanProductTitle(product.name, product.packageSize);

  const eyebrowParts = [
    product.brand,
    product.subcategory || product.categoryId?.name,
  ].filter(Boolean);
  const packMeta = [product.packageSize, product.unit].filter(Boolean).join(' · ');

  const handleIncrement = () => {
    if (quantity < maxAddable) setQuantity((q) => q + 1);
  };

  const handleDecrement = () => {
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, quantity);
    onClose();
  };

  const lineSubtotalRupees = pricing.price * quantity;
  const formattedLineSubtotal = Number.isInteger(lineSubtotalRupees)
    ? String(lineSubtotalRupees)
    : lineSubtotalRupees.toFixed(2);

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#141210]/40 backdrop-blur-[4px] animate-fade-in"
      />

      <div
        className="relative bg-white rounded-t-[28px] sm:rounded-[28px] w-full sm:max-w-[496px] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.04] text-[#1A1816] max-h-[92dvh] flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/95 backdrop-blur-md text-[#5C5650] hover:text-[#1A1816] hover:bg-white shadow-[0_2px_10px_rgba(0,0,0,0.1)] ring-1 ring-black/[0.05] flex items-center justify-center transition-all focus-ring"
          aria-label="Close modal"
        >
          <X className="w-[18px] h-[18px] sm:w-4 sm:h-4" strokeWidth={2.2} />
        </button>

        <div className="overflow-y-auto overscroll-contain">
          {/* Full-Bleed Product Visual */}
          <div className="relative aspect-[4/3] w-full bg-[#F7F6F3] overflow-hidden">
            <img
              src={product.image || PACKSHOT_FALLBACK}
              alt={title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isOutOfStock ? 'grayscale opacity-50' : ''
              }`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PACKSHOT_FALLBACK;
              }}
            />

            {/* Top-left badge: only Out of stock or Discount */}
            {(isOutOfStock || (pricing.hasDiscount && pricing.discountPercent >= 5)) && (
              <div className="absolute top-4 left-4 flex items-center gap-1.5">
                {isOutOfStock && (
                  <span className="px-3 py-1 rounded-full text-[11.5px] font-semibold bg-[#1A1816]/85 backdrop-blur-sm text-white">
                    Out of stock
                  </span>
                )}
                {!isOutOfStock && pricing.hasDiscount && pricing.discountPercent >= 5 && (
                  <span className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-white/95 backdrop-blur-sm text-[#C81E2E] shadow-[0_2px_8px_rgba(0,0,0,0.06)] tabular-nums">
                    {pricing.discountPercent}% OFF
                  </span>
                )}
              </div>
            )}

            {/* Quiet bottom overlay: Veg mark & Save */}
            <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between">
              <div>
                {typeof product.isVeg === 'boolean' && <VegMark isVeg={product.isVeg} />}
              </div>

              {onToggleSave && (
                <SaveHeart
                  saved={isSaved}
                  onToggle={() => onToggleSave(product._id || product.id)}
                  label={title}
                />
              )}
            </div>
          </div>

          {/* Breathable Content Body */}
          <div className="px-6 sm:px-7 pt-6 pb-7">
            {/* Eyebrow, Title & Pack Size */}
            <div>
              {eyebrowParts.length > 0 && (
                <p className="text-[12.5px] font-medium text-[#8A837C] tracking-[0.01em]">
                  {eyebrowParts.join(' · ')}
                </p>
              )}

              <h2
                id="product-detail-title"
                className="mt-1 font-display font-semibold text-[23px] sm:text-[25px] text-[#1A1816] leading-[1.2] tracking-[-0.025em]"
              >
                {title}
              </h2>

              {packMeta && (
                <p className="mt-1.5 text-[13.5px] font-medium text-[#7A736D]">
                  {packMeta}
                </p>
              )}

              {product.description && (
                <p className="mt-4 text-[14px] text-[#66605A] leading-[1.6]">
                  {product.description}
                </p>
              )}
            </div>

            {/* Price & Quantity */}
            <div className="mt-6 pt-5 border-t border-[#F1EFEA] flex items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-semibold text-[26px] text-[#1A1816] tracking-[-0.02em] tabular-nums leading-none">
                    ₹{pricing.priceFormatted}
                  </span>
                  {pricing.hasDiscount && (
                    <span className="text-[14px] text-[#A09992] line-through tabular-nums">
                      ₹{pricing.mrpFormatted}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-[11.5px] text-[#9A938C]">Inclusive of all taxes</span>
                  {pricing.hasDiscount && (
                    <span className="text-[11.5px] font-medium text-[#16A34A]">
                      Save ₹{pricing.savingsFormatted}
                    </span>
                  )}
                </div>
              </div>

              {!isOutOfStock ? (
                inCartQty > 0 && onUpdateQty ? (
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[11px] font-medium text-[#8A837C]">In your bag</span>
                    <div className="inline-flex items-center h-10 rounded-full bg-[#E23744] text-white shadow-[0_4px_14px_rgba(226,55,68,0.24)]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product._id, inCartQty - 1)}
                        className="w-10 h-10 rounded-l-full flex items-center justify-center hover:bg-black/10 transition-colors focus-ring"
                        aria-label="Decrease quantity in bag"
                      >
                        <Minus className="w-4 h-4" strokeWidth={2.4} />
                      </button>
                      <span className="min-w-[26px] text-center text-[15px] font-semibold tabular-nums">
                        {inCartQty}
                      </span>
                      <button
                        type="button"
                        disabled={inCartQty >= availableStock}
                        onClick={() => onUpdateQty(product._id, inCartQty + 1)}
                        className="w-10 h-10 rounded-r-full flex items-center justify-center hover:bg-black/10 transition-colors disabled:opacity-40 focus-ring"
                        aria-label="Increase quantity in bag"
                      >
                        <Plus className="w-4 h-4" strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1 bg-[#F7F6F3] rounded-full p-1">
                    <button
                      type="button"
                      onClick={handleDecrement}
                      disabled={quantity <= 1}
                      className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1A1816] hover:text-[#E23744] disabled:opacity-35 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors focus-ring"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                    <span className="font-semibold text-[15px] px-2 text-[#1A1816] min-w-[28px] text-center tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleIncrement}
                      disabled={quantity >= maxAddable}
                      className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1A1816] hover:text-[#E23744] disabled:opacity-35 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors focus-ring"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                  </div>
                )
              ) : (
                <span className="text-[13px] font-medium text-[#8A837C]">Out of stock</span>
              )}
            </div>

            {/* More in this aisle */}
            {similarProducts.length > 0 && onSelectProduct && (
              <div className="mt-6 pt-5 border-t border-[#F1EFEA]">
                <p className="text-[12.5px] font-medium text-[#8A837C] mb-3.5">
                  More in this aisle
                </p>
                <div className="grid grid-cols-3 gap-3.5">
                  {similarProducts.slice(0, 3).map((item) => {
                    const itemTitle = cleanProductTitle(item.name, item.packageSize);
                    return (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="group text-left rounded-2xl transition-opacity focus-ring"
                      >
                        <div className="aspect-square rounded-[16px] bg-[#F7F6F3] overflow-hidden">
                          <img
                            src={item.image || PACKSHOT_FALLBACK}
                            alt={itemTitle}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = PACKSHOT_FALLBACK;
                            }}
                          />
                        </div>
                        <p className="mt-2 text-[12px] font-medium text-[#1A1816] group-hover:text-[#E23744] transition-colors line-clamp-1">
                          {itemTitle}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#7A736D] tabular-nums">
                          ₹{formatRupeeClean(item.sellingPrice)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-7 pt-4 safe-pb bg-white border-t border-[#F1EFEA] flex items-center justify-between gap-4 shrink-0">
          {inCartQty > 0 ? (
            <>
              <div>
                <span className="block text-[11px] font-medium text-[#8A837C]">Item total</span>
                <strong className="text-[#1A1816] font-semibold tabular-nums text-[17px] leading-tight">
                  ₹{formatRupeeClean(pricing.price * inCartQty)}
                </strong>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-primary h-11 px-7 text-[14px]"
              >
                Done
              </button>
            </>
          ) : (
            <>
              <div>
                {!isOutOfStock ? (
                  <>
                    <span className="block text-[11px] font-medium text-[#8A837C]">Subtotal</span>
                    <strong className="text-[#1A1816] font-semibold tabular-nums text-[17px] leading-tight">
                      ₹{formattedLineSubtotal}
                    </strong>
                  </>
                ) : (
                  <span className="text-[13px] text-[#8A837C]">Restock arriving soon</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={isOutOfStock}
                className="btn-primary h-11 px-6 text-[14px]"
              >
                <ShoppingBag className="w-4 h-4" strokeWidth={2.1} />
                {isOutOfStock ? 'Out of stock' : `Add ${quantity} to bag`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ProductDetailModal;
