import { memo } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getDishVisual } from '../../utils/foodVisuals';
import { VegMark } from '../common/CardBits';

const cleanDescription = (description) =>
  description && !/^freshly prepared .+ specialty at the counter\.?$/i.test(description.trim())
    ? description.trim()
    : '';

const MenuDishCard = memo(
  ({
    item,
    cartQuantity = 0,
    onAdd,
    onIncrement,
    onDecrement,
    disabled = false,
    disabledLabel = 'Unavailable',
    eager = false,
  }) => {
    const isVeg = item.isVeg !== false;
    const visual = getDishVisual(item, 640);
    const description = cleanDescription(item.description);

    const handleImgError = (e) => {
      e.currentTarget.onerror = null;
      e.currentTarget.src = visual.fallback;
    };

    return (
      <article className="group flex flex-col">
        {/* Pure, unobstructed editorial food photograph */}
        <div className="relative aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-[#F5F4F1]">
          <img
            src={visual.src}
            alt={item.name}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={handleImgError}
            className={`w-full h-full object-cover transition-transform duration-500 ease-airy ${
              disabled
                ? 'grayscale-[35%] opacity-75'
                : 'group-hover:scale-[1.03]'
            }`}
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-black/[0.05]"
            aria-hidden="true"
          />
        </div>

        {/* Minimal typography + tactile add control */}
        <div className="pt-2.5 px-0.5 flex-1 flex flex-col">
          <h3
            title={item.name}
            className="text-[14.5px] sm:text-[15px] font-semibold text-[#222222] leading-[1.3] tracking-[-0.012em] line-clamp-2"
          >
            {item.name}
          </h3>

          {description && (
            <p className="mt-0.5 text-[12.5px] text-[#6A6A6A] leading-snug truncate">
              {description}
            </p>
          )}

          <div className="mt-auto pt-2 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <VegMark isVeg={isVeg} className="opacity-90" />
              <span className="text-[14.5px] sm:text-[15px] font-semibold text-[#222222] tabular-nums">
                ₹{item.price}
              </span>
            </div>

            {disabled ? (
              <span className="text-[12px] font-medium text-[#8C8C8C] whitespace-nowrap">
                {disabledLabel}
              </span>
            ) : cartQuantity > 0 ? (
              <div className="inline-flex items-center h-8 rounded-full bg-[#222222] text-white shrink-0">
                <button
                  type="button"
                  onClick={() => onDecrement?.(item)}
                  aria-label={`Remove one ${item.name}`}
                  className="w-8 h-8 rounded-l-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
                >
                  <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
                <span
                  className="min-w-[16px] text-center text-[13px] font-semibold tabular-nums"
                  aria-live="polite"
                >
                  {cartQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => onIncrement?.(item)}
                  aria-label={`Add one more ${item.name}`}
                  className="w-8 h-8 rounded-r-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAdd?.(item)}
                aria-label={`Add ${item.name}`}
                className="h-8 px-3.5 rounded-full border border-[#DCDCDC] bg-white text-[#222222] text-[13px] font-semibold hover:border-[#222222] hover:bg-[#222222] hover:text-white active:scale-[0.96] transition-colors duration-150 focus-ring shrink-0"
              >
                Add
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
);

MenuDishCard.displayName = 'MenuDishCard';

export default MenuDishCard;
