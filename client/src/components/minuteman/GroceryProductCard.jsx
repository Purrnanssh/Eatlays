import { Plus, Minus } from 'lucide-react';
import { VegMark, SaveHeart } from '../common/CardBits';
import {
  PACKSHOT_FALLBACK,
  cleanProductTitle,
  getProductPricing,
} from '../../utils/minutemanCatalogMeta';

/**
 * EatLays Minute Man — Editorial Studio Grocery Product Card
 *
 * Showcases authentic retail packshots on a warm alabaster studio pedestal
 * (`mix-blend-multiply` seamlessly dissolves pure-white retail image bounds),
 * paired with crisp MRP/discount pricing, dietary mark, ETA chip, save heart,
 * and tactile EatLays ADD / crimson quantity stepper.
 */
const GroceryProductCard = ({
  prod,
  inCartQty = 0,
  isSaved = false,
  onToggleSave,
  onOpen,
  onAdd,
  onUpdateQty,
  className = '',
  eager = false,
}) => {
  const availableStock = prod.availableStock !== undefined ? prod.availableStock : 10;
  const isOutOfStock = availableStock <= 0;
  const isLowStock = availableStock > 0 && availableStock <= (prod.lowStockThreshold || 5);

  const pricing = getProductPricing(prod);
  const title = cleanProductTitle(prod.name, prod.packageSize);
  const eyebrow = [prod.brand, prod.packageSize].filter(Boolean).join(' · ');

  return (
    <article
      className={`group relative flex flex-col h-full rounded-[20px] bg-white border border-[#F0EEEA] hover:border-[#E6E2DC] transition-colors duration-300 ease-airy overflow-hidden ${className}`}
    >
      {/* Full-bleed Product Visual */}
      <div className="relative aspect-square w-full bg-[#F8F7F5] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen?.(prod)}
          aria-label={`View ${title}`}
          className="block w-full h-full focus-ring cursor-pointer"
        >
          <img
            src={prod.image || PACKSHOT_FALLBACK}
            alt={title}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-700 ease-airy group-hover:scale-[1.04] ${
              isOutOfStock ? 'grayscale opacity-50' : ''
            }`}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PACKSHOT_FALLBACK;
            }}
          />
        </button>

        {/* Top-left badge: Sold out / Discount / Low stock */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1 pointer-events-none">
          {isOutOfStock ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#222222]/85 text-white backdrop-blur-sm">
              Sold out
            </span>
          ) : pricing.hasDiscount && pricing.discountPercent >= 5 ? (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold tracking-[0.01em] tabular-nums shadow-[0_1px_4px_rgba(0,0,0,0.06)] ${
                pricing.discountPercent >= 25
                  ? 'bg-[#222222] text-white'
                  : 'bg-[#FFF1F2] text-[#C81E2E] border border-[#FFD6DA]'
              }`}
            >
              {pricing.discountPercent}% OFF
            </span>
          ) : isLowStock ? (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 text-[#9A6214] border border-[#F3E2C0]">
              Only {availableStock} left
            </span>
          ) : null}
        </div>

        {/* Top-right save heart — always visible on touch/mobile, hover-reveal on desktop */}
        {onToggleSave && (
          <div
            className={`absolute top-2 right-2 transition-opacity duration-200 ${
              isSaved ? 'opacity-100' : 'opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
            }`}
          >
            <SaveHeart
              saved={isSaved}
              onToggle={() => onToggleSave(prod._id || prod.id)}
              label={title}
            />
          </div>
        )}

        {/* Bottom-left dietary mark */}
        {typeof prod.isVeg === 'boolean' && (
          <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
            <VegMark isVeg={prod.isVeg} />
          </div>
        )}
      </div>

      {/* Product Copy & Tactile Action Row */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-3.5">
        <button
          type="button"
          onClick={() => onOpen?.(prod)}
          className="block w-full text-left rounded focus-ring"
        >
          {eyebrow && (
            <span className="block text-[11.5px] font-medium text-[#7A736D] truncate">
              {eyebrow}
            </span>
          )}
          <h3 className="mt-1 text-[13.5px] sm:text-[14.5px] font-semibold text-[#1F1B18] leading-[1.3] tracking-[-0.01em] line-clamp-2 min-h-[2.6em]">
            {title}
          </h3>
        </button>

        <div className="mt-auto pt-2.5 sm:pt-3 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-1.5 min-w-0">
            <span className="text-[15px] sm:text-[16px] font-bold text-[#1F1B18] tabular-nums leading-none">
              ₹{pricing.priceFormatted}
            </span>
            {pricing.hasDiscount && (
              <span className="text-[11.5px] sm:text-[12px] text-[#9A938C] line-through tabular-nums leading-none">
                ₹{pricing.mrpFormatted}
              </span>
            )}
          </div>

          {!isOutOfStock && onAdd && (
            <div className="shrink-0">
              {inCartQty > 0 ? (
                <div className="inline-flex items-center h-10 sm:h-9 rounded-full bg-[#E23744] text-white shadow-[0_4px_12px_rgba(226,55,68,0.26)]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateQty?.(prod._id, inCartQty - 1);
                    }}
                    className="w-8 h-10 sm:w-8 sm:h-9 rounded-l-full flex items-center justify-center hover:bg-black/10 transition-colors focus-ring"
                    aria-label={`Remove one ${title}`}
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </button>
                  <span className="min-w-[16px] text-center text-[13px] font-bold tabular-nums">
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    disabled={inCartQty >= availableStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateQty?.(prod._id, inCartQty + 1);
                    }}
                    className="w-8 h-10 sm:w-8 sm:h-9 rounded-r-full flex items-center justify-center hover:bg-black/10 transition-colors disabled:opacity-40 focus-ring"
                    aria-label={`Add one more ${title}`}
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdd(prod, 1);
                  }}
                  aria-label={`Add ${title} to bag`}
                  className="h-10 sm:h-9 px-3.5 sm:px-4 rounded-full border border-[#E23744]/30 bg-[#FFF5F5] text-[#E23744] hover:bg-[#FFECEE] hover:border-[#E23744]/50 text-[12.5px] font-bold tracking-[0.02em] active:scale-[0.97] transition-colors duration-200 focus-ring"
                >
                  ADD
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default GroceryProductCard;
