import { Clock, Minus, Plus } from 'lucide-react';
import { getDishVisual, getOutletHighlights } from '../../utils/foodVisuals';
import { useSavedItems } from '../../hooks/useSavedItems';
import { PhotoBadge, Rating, SaveHeart, VegMark } from './CardBits';

const cleanText = (description) =>
  description && !/^freshly prepared .+ specialty at the counter\.?$/i.test(description.trim())
    ? description.trim()
    : '';

/**
 * Food card
 *  - variant="poster": listing-style card for browsing rows — square photo, save heart,
 *    an optional badge, then name and rating over price and kitchen.
 *  - variant="menu": horizontal menu row for a kitchen's menu with an Add button
 *    that docks onto the photo and turns into a quantity stepper.
 */
const FoodCard = ({
  item,
  variant = 'poster',
  onAction,
  cartQuantity = 0,
  onIncrement,
  onDecrement,
  disabled = false,
  disabledLabel = 'Unavailable',
  eager = false,
}) => {
  const isVeg = item.isVeg !== false;
  const visual = getDishVisual(item, variant === 'poster' ? 720 : 480);
  const fallbackImg = visual.fallback;
  const imgSrc = visual.src;
  const description = cleanText(item.description);
  const itemId = item.id || item._id;
  const { isSaved, toggle } = useSavedItems('dishes');

  const onImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallbackImg;
  };

  if (variant === 'poster') {
    const rating = item.rating || (item.outlet ? getOutletHighlights(item.outlet).rating : null);
    const badge = item.badge || null;

    return (
      <article
        role="link"
        tabIndex={0}
        aria-label={`${item.name}${item.outlet ? ` from ${item.outlet}` : ''}, ₹${item.price}`}
        onClick={() => onAction?.(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onAction?.(item);
          }
        }}
        className="group cursor-pointer rounded-[20px] focus-ring"
      >
        <div className="relative aspect-square w-full rounded-[20px] overflow-hidden bg-[#F2F2F2]">
          <img
            src={imgSrc}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            className="w-full h-full object-cover transition-transform duration-700 ease-airy group-hover:scale-[1.04]"
            onError={onImgError}
          />
          {badge && <PhotoBadge className="absolute top-3 left-3">{badge}</PhotoBadge>}
          {itemId && (
            <SaveHeart
              className="absolute top-3 right-3"
              saved={isSaved(itemId)}
              onToggle={() => toggle(itemId)}
              label={item.name}
            />
          )}
        </div>

        <div className="pt-3.5 px-0.5">
          <h3 className="text-[15.5px] leading-[21px] font-semibold text-[#222222] truncate">{item.name}</h3>
          {(item.outlet || item.category) && (
            <p className="mt-1 text-[14px] leading-[19px] text-[#6A6A6A] truncate">{item.outlet || item.category}</p>
          )}
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[15px] leading-[20px] font-semibold text-[#222222] tabular-nums">₹{item.price}</span>
            <Rating value={rating} />
          </div>
        </div>
      </article>
    );
  }

  // variant === 'menu'
  const action = disabled ? (
    <span className="inline-flex items-center h-10 sm:h-9 px-3.5 rounded-full bg-[#F4F2EF] text-[12.5px] font-semibold text-[#8C8580] whitespace-nowrap">
      {disabledLabel}
    </span>
  ) : cartQuantity > 0 ? (
    <div className="inline-flex items-center h-10 sm:h-9 rounded-full bg-[#E23744] text-white">
      <button
        type="button"
        onClick={() => onDecrement?.(item)}
        className="w-10 h-10 sm:w-9 sm:h-9 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
        aria-label={`Remove one ${item.name}`}
      >
        <Minus className="w-3.5 h-3.5" strokeWidth={2.75} />
      </button>
      <span className="min-w-[18px] text-center font-bold text-[14px] tabular-nums" aria-live="polite">
        {cartQuantity}
      </span>
      <button
        type="button"
        onClick={() => onIncrement?.(item)}
        className="w-10 h-10 sm:w-9 sm:h-9 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors focus-ring"
        aria-label={`Add one more ${item.name}`}
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={2.75} />
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => onAction?.(item)}
      aria-label={`Add ${item.name}`}
      className="inline-flex items-center gap-1.5 h-10 sm:h-9 pl-4 pr-3.5 rounded-full bg-[#FFF1F2] text-[#E23744] font-bold text-[13px] tracking-[0.04em] hover:bg-[#FFE4E6] transition-colors duration-150 focus-ring"
    >
      ADD
      <Plus className="w-3.5 h-3.5" strokeWidth={3} />
    </button>
  );

  return (
    <article
      className={`relative flex gap-3 sm:gap-4 p-3 pr-3.5 sm:pr-4 rounded-[22px] bg-white ring-1 ring-[#EFECE8] ${
        disabled ? 'opacity-[0.88]' : ''
      }`}
    >
      <div className="relative shrink-0 w-[96px] h-[96px] min-[390px]:w-[104px] min-[390px]:h-[104px] sm:w-[118px] sm:h-[118px] rounded-[16px] overflow-hidden bg-[#F4F2EF]">
        <img
          src={imgSrc}
          alt={item.name}
          loading={eager ? 'eager' : 'lazy'}
          className={`w-full h-full object-cover ${
            disabled ? 'saturate-[0.85]' : ''
          }`}
          onError={onImgError}
        />
        <div className="absolute inset-0 rounded-[16px] ring-1 ring-inset ring-black/5" aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0 flex flex-col py-0.5 sm:py-1">
        <div className="flex items-start gap-2">
          <VegMark isVeg={isVeg} className="mt-[4px]" />
          <h4 className="text-[15px] sm:text-[16px] font-semibold text-[#1F1B18] leading-[1.3] tracking-[-0.01em] line-clamp-2">
            {item.name}
          </h4>
        </div>
        {description ? (
          <p className="mt-1 sm:pl-[21px] text-[13px] text-[#7A736D] leading-[1.45] line-clamp-2">{description}</p>
        ) : item.prepTime ? (
          <p className="mt-1 sm:pl-[21px] inline-flex items-center gap-1.5 text-[12.5px] text-[#7A736D]">
            <Clock className="w-3.5 h-3.5" /> {item.prepTime}
          </p>
        ) : null}

        <div className="mt-auto pt-2.5 sm:pt-3 sm:pl-[21px] flex items-center justify-between gap-2.5">
          <span className="text-[16px] font-bold text-[#1F1B18] tabular-nums tracking-[-0.01em]">₹{item.price}</span>
          {action}
        </div>
      </div>
    </article>
  );
};

export default FoodCard;
