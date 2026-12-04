import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { getDishVisual } from '../../utils/foodVisuals';
import { useSavedItems } from '../../hooks/useSavedItems';
import { PhotoBadge, Rating, SaveHeart, VegMark } from '../common/CardBits';

const CravingDishCard = ({
  dish,
  shopLabel,
  cartQuantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
  onInspect,
  eager = false,
}) => {
  const shop = dish.shop || {};
  const displayShopName = shopLabel || shop.name;
  const isOpen = shop.isOpen !== false;
  const isOrderable = Boolean(dish.isOrderable && isOpen && !dish.isShowcaseOnly);
  const visual = getDishVisual(dish, 720);
  const { isSaved, toggle } = useSavedItems('dishes');
  const saveId = dish._id || dish.uid;

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = visual.fallback;
  };

  return (
    <article className="group flex flex-col">
      {/* Frameless editorial photo */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onInspect?.(dish)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onInspect?.(dish);
          }
        }}
        aria-label={`View ${dish.name} from ${shop.name}, ₹${dish.price}`}
        className="relative aspect-[4/3] w-full rounded-[18px] overflow-hidden bg-[#F4F3F0] cursor-pointer focus-ring"
      >
        <img
          src={visual.src}
          alt={dish.name}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={handleImgError}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] ${
            !isOpen ? 'grayscale-[50%] opacity-80' : ''
          }`}
        />

        {/* Hairline inset edge keeps bright imagery crisp against the white canvas */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[18px] ring-1 ring-inset ring-black/[0.04] group-hover:ring-black/[0.08] transition-colors duration-300"
          aria-hidden="true"
        />

        {!isOpen && (
          <PhotoBadge tone="dark" className="absolute top-3 left-3">
            Closed
          </PhotoBadge>
        )}

        {saveId && (
          <SaveHeart
            className="absolute top-3 right-3"
            saved={isSaved(saveId)}
            onToggle={() => toggle(saveId)}
            label={dish.name}
          />
        )}

        {/* Quiet tactile quick-add docked in the photo corner */}
        {isOrderable && (
          cartQuantity > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="absolute bottom-3 right-3 inline-flex items-center h-10 sm:h-9 rounded-full bg-[#222222] text-white shadow-[0_4px_12px_rgba(0,0,0,0.22)]"
            >
              <button
                type="button"
                onClick={() => onDecrement?.(dish)}
                aria-label={`Remove one ${dish.name}`}
                className="w-9 h-10 sm:w-8 sm:h-9 rounded-l-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
              <span
                className="min-w-[18px] text-center font-semibold text-[13.5px] tabular-nums"
                aria-live="polite"
              >
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onIncrement?.(dish)}
                aria-label={`Add one more ${dish.name}`}
                className="w-9 h-10 sm:w-8 sm:h-9 rounded-r-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAdd?.(dish);
              }}
              onKeyDown={(e) => e.stopPropagation()}
              aria-label={`Add ${dish.name} from ${shop.name}`}
              className="absolute bottom-3 right-3 w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/95 backdrop-blur-sm text-[#222222] shadow-[0_2px_8px_rgba(0,0,0,0.16)] ring-1 ring-black/[0.06] flex items-center justify-center hover:bg-white hover:shadow-[0_3px_10px_rgba(0,0,0,0.2)] active:scale-95 transition-[background-color,box-shadow,transform] duration-150 focus-ring"
            >
              <Plus className="w-4 h-4" strokeWidth={2.4} />
            </button>
          )
        )}
      </div>

      {/* Minimal 3-line typography */}
      <div className="pt-3 px-0.5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onInspect?.(dish)}
            className="min-w-0 flex-1 text-left focus-ring rounded-sm"
          >
            <h3 className="text-[15.5px] leading-[21px] font-semibold text-[#222222] tracking-[-0.012em] truncate">
              {dish.name}
            </h3>
          </button>
          <Rating value={shop.rating || '4.8'} />
        </div>

        <div className="mt-0.5 min-w-0">
          <Link
            to={`/student/shop/${shop._id}`}
            aria-label={`Visit ${displayShopName} menu`}
            className="inline-block max-w-full align-top text-[14px] leading-[19px] text-[#6A6A6A] hover:text-[#222222] hover:underline underline-offset-2 decoration-[#D4D4D4] truncate transition-colors focus-ring rounded-sm"
          >
            {displayShopName}
          </Link>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5 leading-[20px] tabular-nums">
            <span className="text-[15px] font-semibold text-[#222222]">₹{dish.price}</span>
            <span className="text-[#C2C2C2]" aria-hidden="true">·</span>
            <span className="text-[13.5px] text-[#6A6A6A]">~{shop.prepTime || 10} min</span>
          </div>
          <VegMark isVeg={dish.isVeg !== false} className="opacity-85" />
        </div>
      </div>
    </article>
  );
};

export default CravingDishCard;
