import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Minus, Plus, Star, X } from 'lucide-react';
import { getDishVisual } from '../../utils/foodVisuals';
import { cleanDishDescription, getDishBadge, getDishFlavorTags } from '../../utils/dishesCache';
import { useSavedItems } from '../../hooks/useSavedItems';
import { lockScroll } from '../../utils/scrollLock';
import { PhotoBadge, SaveHeart, VegMark } from '../common/CardBits';

const DishQuickViewModal = ({
  dish,
  cravingQuery = '',
  cartQuantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
  onClose,
}) => {
  const { isSaved, toggle } = useSavedItems('dishes');

  useEffect(() => {
    if (!dish) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    const unlock = lockScroll();
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  const shop = dish.shop || {};
  const isOpen = shop.isOpen !== false;
  const isOrderable = Boolean(dish.isOrderable && isOpen && !dish.isShowcaseOnly);
  const visual = getDishVisual(dish, 1000);
  const badge = getDishBadge(dish);
  const description = cleanDishDescription(dish.description);
  const flavorTags = getDishFlavorTags(dish, cravingQuery);
  const saveId = dish._id || dish.uid;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-quickview-title"
    >
      <button
        type="button"
        aria-label="Close dish details"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] animate-fade-in cursor-default"
      />

      <div className="relative w-full sm:max-w-[500px] max-h-[92dvh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-float overflow-hidden animate-sheet-up">
        {/* Hero Photo */}
        <div className="relative aspect-[16/10] w-full bg-[#F4F2EF] shrink-0 overflow-hidden">
          <img
            src={visual.src}
            alt={dish.name}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = visual.fallback;
            }}
            className={`w-full h-full object-cover ${!isOpen ? 'grayscale-[55%] opacity-85' : ''}`}
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/30 to-transparent"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3 left-3 w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/95 hover:bg-white text-[#222222] shadow-[0_2px_10px_rgba(0,0,0,0.16)] flex items-center justify-center transition-transform active:scale-95 focus-ring"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2.4} />
          </button>

          {badge && (
            <PhotoBadge tone={badge.tone} className="absolute bottom-3.5 left-3.5">
              {badge.label}
            </PhotoBadge>
          )}

          {saveId && (
            <SaveHeart
              className="absolute top-3.5 right-3.5"
              saved={isSaved(saveId)}
              onToggle={() => toggle(saveId)}
              label={dish.name}
            />
          )}
        </div>

        {/* Details */}
        <div className="overflow-y-auto overscroll-contain p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#7A736D]">
            <VegMark isVeg={dish.isVeg !== false} />
            <span>{dish.isVeg !== false ? 'Pure Veg' : 'Non-Veg'}</span>
            {dish.category && (
              <>
                <span aria-hidden="true">·</span>
                <span>{dish.category}</span>
              </>
            )}
          </div>

          <h2
            id="dish-quickview-title"
            className="mt-2 text-[22px] sm:text-[25px] font-bold tracking-[-0.03em] leading-[1.15] text-[#222222]"
          >
            {dish.name}
          </h2>

          {description ? (
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#6A6A6A]">{description}</p>
          ) : (
            <p className="mt-2 text-[14px] leading-relaxed text-[#6A6A6A]">
              Prepared fresh to order at {shop.name}. Pre-order now and pick it up hot without waiting in line.
            </p>
          )}

          {flavorTags.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {flavorTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center h-7 px-3 rounded-full bg-[#F8F7F4] border border-[#EFECE8] text-[12.5px] font-medium text-[#4A443F]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Kitchen Card */}
          <div className="mt-5 p-4 rounded-2xl bg-[#F8F7F4] border border-[#EFECE8]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#8C8580]">
                  Served by
                </p>
                <p className="mt-0.5 text-[16px] font-bold text-[#222222] truncate">{shop.name}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-[13px] text-[#6A6A6A]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                  <span className="truncate">{shop.courtName || 'Campus Café'}</span>
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-semibold ${
                  isOpen
                    ? 'bg-[#ECFDF3] text-[#15803D] ring-1 ring-[#BBF7D0]'
                    : 'bg-[#EBE7E1] text-[#6A6A6A]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-[#16A34A]' : 'bg-[#8C8580]'}`}
                  aria-hidden="true"
                />
                {isOpen ? 'Open now' : 'Closed'}
              </span>
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#EAE6DF] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-[13px] text-[#4A443F] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#7A736D]" strokeWidth={2.2} />
                  ~{shop.prepTime || 10} min
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#222222]">
                  <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
                  {shop.rating || '4.8'}
                </span>
              </div>

              <Link
                to={`/student/shop/${shop._id}`}
                onClick={onClose}
                className="group inline-flex items-center gap-1 text-[13px] font-semibold text-[#222222] hover:text-[#E23744] transition-colors focus-ring rounded-md"
              >
                Full menu
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <footer className="flex items-center justify-between gap-3 sm:gap-4 px-5 sm:px-6 pt-4 safe-pb border-t border-[#EBEBEB] bg-white shrink-0">
          <div>
            <span className="block text-[12px] font-medium text-[#8C8580]">Price</span>
            <span className="text-[22px] font-bold tracking-[-0.02em] text-[#222222] tabular-nums">
              ₹{dish.price}
            </span>
          </div>

          {isOrderable ? (
            cartQuantity > 0 ? (
              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center h-12 rounded-full bg-[#F4F2EF] text-[#222222] px-1">
                  <button
                    type="button"
                    onClick={() => onDecrement?.(dish)}
                    aria-label={`Remove one ${dish.name}`}
                    className="w-10 h-10 rounded-full hover:bg-white flex items-center justify-center transition-colors focus-ring"
                  >
                    <Minus className="w-4 h-4" strokeWidth={2.6} />
                  </button>
                  <span className="min-w-[26px] text-center font-bold text-[15px] tabular-nums">
                    {cartQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onIncrement?.(dish)}
                    aria-label={`Add one more ${dish.name}`}
                    className="w-10 h-10 rounded-full hover:bg-white flex items-center justify-center transition-colors focus-ring"
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.6} />
                  </button>
                </div>

                <Link
                  to="/student/cart"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 h-12 px-5 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-white text-[14.5px] font-semibold transition-colors focus-ring"
                >
                  View tray
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAdd?.(dish)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-white text-[15px] font-semibold tabular-nums transition-colors active:scale-[0.985] focus-ring"
              >
                Add to tray · ₹{dish.price}
              </button>
            )
          ) : (
            <Link
              to={`/student/shop/${shop._id}`}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 h-12 px-5 sm:px-6 max-w-[230px] rounded-full bg-[#222222] hover:bg-black text-white text-[14.5px] font-semibold transition-colors focus-ring"
            >
              <span className="truncate">Visit {shop.name}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
};

export default DishQuickViewModal;
