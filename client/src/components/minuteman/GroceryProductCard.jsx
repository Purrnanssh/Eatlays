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
 * paired with crisp pricing, dietary mark, save heart,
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
  compactOnMobile = false,
}) => {
  const availableStock = prod.availableStock !== undefined ? prod.availableStock : 10;
  const isOutOfStock = availableStock <= 0;
  const isLowStock = availableStock > 0 && availableStock <= (prod.lowStockThreshold || 5);

  const pricing = getProductPricing(prod);
  const title = cleanProductTitle(prod.name, prod.packageSize);
  const eyebrow = [prod.brand, prod.packageSize].filter(Boolean).join(' · ');

  return (
    <article
      className={`group relative flex flex-col h-full bg-white border border-[#F0EEEA] hover:border-[#E6E2DC] transition-colors duration-300 ease-airy overflow-hidden ${
        compactOnMobile ? 'rounded-[14px] sm:rounded-[20px]' : 'rounded-[20px]'
      } ${className}`}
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

        {/* Top-left badge: Sold out / Low stock */}
        <div
          className={`absolute flex flex-col items-start gap-1 pointer-events-none ${
            compactOnMobile ? 'top-1.5 left-1.5 sm:top-2.5 sm:left-2.5' : 'top-2.5 left-2.5'
          }`}
        >
          {isOutOfStock ? (
            <span
              className={`rounded-full font-semibold bg-[#222222]/85 text-white backdrop-blur-sm ${
                compactOnMobile ? 'px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9.5px] sm:text-[11px]' : 'px-2.5 py-1 text-[11px]'
              }`}
            >
              Sold out
            </span>
          ) : isLowStock ? (
            <span
              className={`rounded-full font-semibold bg-white/95 text-[#9A6214] border border-[#F3E2C0] ${
                compactOnMobile ? 'px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[11px]' : 'px-2 py-0.5 text-[11px]'
              }`}
            >
              Only {availableStock} left
            </span>
          ) : null}
        </div>

        {/* Top-right save heart — always visible on touch/mobile, hover-reveal on desktop */}
        {onToggleSave && (
          <div
            className={`absolute transition-opacity duration-200 ${
              compactOnMobile ? 'top-1.5 right-1.5 sm:top-2 sm:right-2' : 'top-2 right-2'
            } ${
              isSaved ? 'opacity-100' : 'opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
            }`}
          >
            <SaveHeart
              saved={isSaved}
              onToggle={() => onToggleSave(prod._id || prod.id)}
              label={title}
              iconClassName={compactOnMobile ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6'}
            />
          </div>
        )}

        {/* Bottom-left dietary mark */}
        {typeof prod.isVeg === 'boolean' && (
          <div
            className={`absolute pointer-events-none ${
              compactOnMobile ? 'bottom-1.5 left-1.5 sm:bottom-2.5 sm:left-2.5' : 'bottom-2.5 left-2.5'
            }`}
          >
            <VegMark isVeg={prod.isVeg} />
          </div>
        )}
      </div>

      {/* Product Copy & Tactile Action Row */}
      <div className={`flex flex-col flex-1 ${compactOnMobile ? 'p-2 sm:p-3.5' : 'p-2.5 sm:p-3.5'}`}>
        <button
          type="button"
          onClick={() => onOpen?.(prod)}
          className="block w-full text-left rounded focus-ring"
        >
          {eyebrow && (
            <span
              className={`block font-medium text-[#7A736D] truncate ${
                compactOnMobile ? 'text-[10.5px] sm:text-[11.5px]' : 'text-[11.5px]'
              }`}
            >
              {eyebrow}
            </span>
          )}
          <h3
            className={`font-semibold text-[#1F1B18] tracking-[-0.01em] line-clamp-2 ${
              compactOnMobile
                ? 'mt-0.5 sm:mt-1 text-[12px] sm:text-[14.5px] leading-[1.28] sm:leading-[1.3] min-h-[2.56em] sm:min-h-[2.6em]'
                : 'mt-1 text-[13.5px] sm:text-[14.5px] leading-[1.3] min-h-[2.6em]'
            }`}
          >
            {title}
          </h3>
        </button>

        <div
          className={`mt-auto flex items-center justify-between ${
            compactOnMobile ? 'pt-2 sm:pt-3 gap-1 sm:gap-2' : 'pt-2.5 sm:pt-3 gap-1.5 sm:gap-2'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-1.5 min-w-0">
            <span
              className={`font-bold text-[#1F1B18] tabular-nums leading-none ${
                compactOnMobile ? 'text-[13px] sm:text-[16px]' : 'text-[15px] sm:text-[16px]'
              }`}
            >
              ₹{pricing.priceFormatted}
            </span>
          </div>

          {!isOutOfStock && onAdd && (
            <div className="shrink-0">
              {inCartQty > 0 ? (
                <div
                  className={`inline-flex items-center rounded-full bg-[#E23744] text-white shadow-[0_4px_12px_rgba(226,55,68,0.26)] ${
                    compactOnMobile ? 'h-7 sm:h-9' : 'h-10 sm:h-9'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateQty?.(prod._id, inCartQty - 1);
                    }}
                    className={`rounded-l-full flex items-center justify-center hover:bg-black/10 transition-colors focus-ring ${
                      compactOnMobile ? 'w-6 h-7 sm:w-8 sm:h-9' : 'w-8 h-10 sm:w-8 sm:h-9'
                    }`}
                    aria-label={`Remove one ${title}`}
                  >
                    <Minus
                      className={compactOnMobile ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-3.5 h-3.5'}
                      strokeWidth={2.6}
                    />
                  </button>
                  <span
                    className={`text-center font-bold tabular-nums ${
                      compactOnMobile
                        ? 'min-w-[14px] sm:min-w-[16px] text-[11.5px] sm:text-[13px]'
                        : 'min-w-[16px] text-[13px]'
                    }`}
                  >
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    disabled={inCartQty >= availableStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateQty?.(prod._id, inCartQty + 1);
                    }}
                    className={`rounded-r-full flex items-center justify-center hover:bg-black/10 transition-colors disabled:opacity-40 focus-ring ${
                      compactOnMobile ? 'w-6 h-7 sm:w-8 sm:h-9' : 'w-8 h-10 sm:w-8 sm:h-9'
                    }`}
                    aria-label={`Add one more ${title}`}
                  >
                    <Plus
                      className={compactOnMobile ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-3.5 h-3.5'}
                      strokeWidth={2.6}
                    />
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
                  className={`rounded-full border border-[#E23744]/30 bg-[#FFF5F5] text-[#E23744] hover:bg-[#FFECEE] hover:border-[#E23744]/50 font-bold tracking-[0.02em] active:scale-[0.97] transition-colors duration-200 focus-ring ${
                    compactOnMobile
                      ? 'h-7 sm:h-9 px-2.5 sm:px-4 text-[11px] sm:text-[12.5px]'
                      : 'h-10 sm:h-9 px-3.5 sm:px-4 text-[12.5px]'
                  }`}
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
