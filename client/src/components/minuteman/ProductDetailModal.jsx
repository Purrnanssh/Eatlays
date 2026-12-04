import { useEffect, useState } from 'react';
import { X, Plus, Minus, ShoppingBag, Package, MapPin, Zap, ShieldCheck } from 'lucide-react';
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
  destinationHubName,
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
  const isLowStock = availableStock > 0 && availableStock <= (product.lowStockThreshold || 5);
  const maxAddable = Math.max(1, availableStock - inCartQty);

  const pricing = getProductPricing(product);
  const title = cleanProductTitle(product.name, product.packageSize);
  const eta = product.deliveryEta || '10 mins';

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

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#1F1B18]/45 backdrop-blur-[2px] animate-fade-in"
      />

      <div
        className="relative bg-[#FFFFFF] border border-[#EBEBEB] rounded-t-[28px] sm:rounded-[28px] w-full sm:max-w-[540px] overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.2)] text-[#1F1B18] max-h-[92vh] flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/95 backdrop-blur-sm border border-[#EBEBEB] text-[#6A6A6A] hover:text-[#1F1B18] hover:border-[#222222] shadow-sm flex items-center justify-center transition-colors focus-ring"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" strokeWidth={2.3} />
        </button>

        <div className="overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {/* Luminous Studio Packshot Showcase */}
          <div className="relative aspect-[4/3] rounded-[22px] overflow-hidden bg-gradient-to-b from-[#FBFAF8] to-[#F3F0EA] border border-[#EFECE6] p-6 sm:p-8 flex items-center justify-center">
            <img
              src={product.image || PACKSHOT_FALLBACK}
              alt={title}
              referrerPolicy="no-referrer"
              className={`max-h-full max-w-full object-contain mix-blend-multiply drop-shadow-[0_14px_26px_rgba(31,27,24,0.12)] ${
                isOutOfStock ? 'grayscale opacity-50' : ''
              }`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PACKSHOT_FALLBACK;
              }}
            />

            {/* Top-left badges */}
            <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5">
              {isOutOfStock ? (
                <span className="px-3 py-1 rounded-full text-[11.5px] font-semibold bg-[#222222] text-white">
                  Out of stock
                </span>
              ) : isLowStock ? (
                <span className="px-3 py-1 rounded-full text-[11.5px] font-semibold bg-[#E23744] text-white">
                  Only {availableStock} left
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-[11.5px] font-semibold bg-white/95 text-[#1F6E43] border border-[#D4EBD9]">
                  In stock ({availableStock})
                </span>
              )}

              {pricing.hasDiscount && pricing.discountPercent >= 5 && (
                <span className="px-2.5 py-1 rounded-full text-[11.5px] font-bold bg-[#FFF1F2] text-[#C81E2E] border border-[#FFD6DA] tabular-nums">
                  {pricing.discountPercent}% OFF
                </span>
              )}
            </div>

            {/* Bottom-left delivery ETA & hub */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {typeof product.isVeg === 'boolean' && <VegMark isVeg={product.isVeg} />}
                <span className="inline-flex items-center gap-1 bg-white/95 border border-[#ECE8E1] px-2.5 py-1 rounded-full text-[11.5px] font-semibold text-[#1F1B18] shadow-sm">
                  <Zap className="w-3 h-3 text-[#E23744] fill-[#E23744]" />
                  {eta}
                </span>
                {destinationHubName && (
                  <span className="hidden sm:inline-flex items-center gap-1 bg-white/95 border border-[#ECE8E1] px-2.5 py-1 rounded-full text-[11.5px] text-[#5C554F] shadow-sm">
                    <MapPin className="w-3 h-3 text-[#E23744]" />
                    <span className="truncate max-w-[180px]">{destinationHubName}</span>
                  </span>
                )}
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

          {/* Product Meta & Copy */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[12.5px] flex-wrap">
              <div className="flex items-center gap-1.5 text-[#E23744] font-semibold">
                <span>{product.categoryId?.name || 'Grocery'}</span>
                {product.subcategory && (
                  <>
                    <span className="text-[#CFC9C0]">·</span>
                    <span className="text-[#7A736D] font-medium">{product.subcategory}</span>
                  </>
                )}
              </div>
              {product.brand && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#F7F5F2] text-[#5C554F] font-semibold text-[12px]">
                  {product.brand}
                </span>
              )}
            </div>

            <h2
              id="product-detail-title"
              className="font-display font-bold text-[22px] sm:text-[24px] text-[#1F1B18] leading-[1.2] tracking-[-0.025em]"
            >
              {title}
            </h2>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {product.packageSize && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBFAF8] border border-[#EFECE8] text-[12.5px] font-medium text-[#5C554F]">
                  <Package className="w-3.5 h-3.5 text-[#8C847C]" />
                  {product.packageSize}
                  {product.unit ? ` · ${product.unit}` : ''}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EDF6F0] text-[12px] font-medium text-[#1F6E43]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Quality checked
              </span>
            </div>

            <p className="text-[14px] text-[#6A6A6A] leading-relaxed pt-1">
              {product.description || 'Authentic sealed retail grocery product delivered fresh to your room.'}
            </p>
          </div>

          {/* Price & Quantity Selector */}
          <div className="pt-4 border-t border-[#EFECE8] flex items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-[26px] text-[#1F1B18] tabular-nums leading-none">
                  ₹{pricing.priceFormatted}
                </span>
                {pricing.hasDiscount && (
                  <span className="text-[14px] text-[#9A938C] line-through tabular-nums">
                    MRP ₹{pricing.mrpFormatted}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[11.5px] text-[#8C847C]">Inclusive of all taxes</span>
                {pricing.hasDiscount && (
                  <span className="text-[11.5px] font-semibold text-[#16A34A]">
                    Save ₹{pricing.savingsFormatted}
                  </span>
                )}
              </div>
            </div>

            {!isOutOfStock ? (
              inCartQty > 0 && onUpdateQty ? (
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[11px] font-medium text-[#7A736D]">In your bag</span>
                  <div className="inline-flex items-center h-10 rounded-full bg-[#E23744] text-white shadow-[0_4px_14px_rgba(226,55,68,0.28)]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product._id, inCartQty - 1)}
                      className="w-10 h-10 rounded-l-full flex items-center justify-center hover:bg-black/10 transition-colors focus-ring"
                      aria-label="Decrease quantity in bag"
                    >
                      <Minus className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                    <span className="min-w-[26px] text-center text-[15px] font-bold tabular-nums">
                      {inCartQty}
                    </span>
                    <button
                      type="button"
                      disabled={inCartQty >= availableStock}
                      onClick={() => onUpdateQty(product._id, inCartQty + 1)}
                      className="w-10 h-10 rounded-r-full flex items-center justify-center hover:bg-black/10 transition-colors disabled:opacity-40 focus-ring"
                      aria-label="Increase quantity in bag"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 bg-[#FBFAF8] border border-[#E7E2DA] rounded-full p-1">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    disabled={quantity <= 1}
                    className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#1F1B18] hover:text-[#E23744] disabled:opacity-35 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors focus-ring"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </button>
                  <span className="font-bold text-[15px] px-2 text-[#1F1B18] min-w-[28px] text-center tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={handleIncrement}
                    disabled={quantity >= maxAddable}
                    className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#1F1B18] hover:text-[#E23744] disabled:opacity-35 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors focus-ring"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </button>
                </div>
              )
            ) : (
              <span className="text-[13px] font-semibold text-[#E23744]">Currently unavailable</span>
            )}
          </div>

          {/* More from this aisle */}
          {similarProducts.length > 0 && onSelectProduct && (
            <div className="pt-4 border-t border-[#EFECE8]">
              <p className="text-[13px] font-semibold text-[#5C554F] mb-2.5">More in this aisle</p>
              <div className="grid grid-cols-3 gap-2.5">
                {similarProducts.slice(0, 3).map((item) => {
                  const itemTitle = cleanProductTitle(item.name, item.packageSize);
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="group text-left rounded-2xl border border-[#EFECE8] hover:border-[#D8D1C7] bg-[#FBFAF8] p-2 transition-colors focus-ring"
                    >
                      <div className="aspect-square rounded-xl bg-white p-2 flex items-center justify-center overflow-hidden">
                        <img
                          src={item.image || PACKSHOT_FALLBACK}
                          alt={itemTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = PACKSHOT_FALLBACK;
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11.5px] font-semibold text-[#1F1B18] line-clamp-1">
                        {itemTitle}
                      </p>
                      <p className="text-[11.5px] font-bold text-[#6A6A6A] tabular-nums">
                        ₹{formatRupeeClean(item.sellingPrice)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[#FBFAF8] border-t border-[#EFECE8] flex items-center justify-between gap-4 shrink-0">
          {inCartQty > 0 ? (
            <>
              <div className="text-[13px] text-[#6A6A6A]">
                Item total:{' '}
                <strong className="text-[#1F1B18] font-bold tabular-nums text-[15px]">
                  ₹{formatRupeeClean(pricing.price * inCartQty)}
                </strong>
              </div>
              <button type="button" onClick={onClose} className="btn-primary px-6 py-2.5 text-[13.5px]">
                Done
              </button>
            </>
          ) : (
            <>
              <div className="text-[13px] text-[#6A6A6A]">
                {!isOutOfStock ? (
                  <span>
                    Subtotal:{' '}
                    <strong className="text-[#1F1B18] font-bold tabular-nums text-[15.5px]">
                      ₹{formattedLineSubtotal}
                    </strong>
                  </span>
                ) : (
                  <span>Restock arriving soon</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={isOutOfStock}
                className="btn-primary px-6 py-2.5 text-[13.5px]"
              >
                <ShoppingBag className="w-4 h-4" />
                {isOutOfStock ? 'Out of stock' : `Add ${quantity} to bag`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailModal;
