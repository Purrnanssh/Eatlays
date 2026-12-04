import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { FALLBACK_FOOD_IMAGE, getKitchenVisual, getOutletHighlights } from '../../utils/foodVisuals';
import { useSavedItems } from '../../hooks/useSavedItems';
import { PhotoBadge, Rating, SaveHeart } from './CardBits';

/** Kitchen listing card — photo first, then name and rating over food court and prep time. */
const CanteenCard = ({ shop, eager = false }) => {
  const shopId = shop._id || shop.id;
  const isOpen = shop.isOpen !== false;
  const locationName = shop.foodCourtId?.name || shop.location || 'Campus Café';
  const highlights = getOutletHighlights(shop.name, shop.description);
  const rating = shop.rating || highlights.rating || '4.8';
  const prep = shop.prepTime ? shop.prepTime : `~${shop.estimatedPreparationTime || 10} min`;
  const { isSaved, toggle } = useSavedItems('kitchens');
  const visual = getKitchenVisual(shop, 900);

  return (
    <Link to={`/student/shop/${shopId}`} className="group block rounded-[20px] focus-ring">
      <div className="relative aspect-[20/19] w-full rounded-[20px] overflow-hidden bg-[#F2F2F2]">
        <img
          src={visual.src}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          style={{ objectPosition: visual.objectPosition }}
          className={`w-full h-full object-cover transition-transform duration-700 ease-airy group-hover:scale-[1.04] ${
            !isOpen ? 'grayscale-[60%] opacity-80' : ''
          }`}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_FOOD_IMAGE;
          }}
        />
        {!isOpen && (
          <PhotoBadge tone="dark" className="absolute top-3 left-3">Closed now</PhotoBadge>
        )}
        {shopId && (
          <SaveHeart
            className="absolute top-3 right-3"
            saved={isSaved(shopId)}
            onToggle={() => toggle(shopId)}
            label={shop.name}
          />
        )}
      </div>

      <div className="pt-3.5 px-0.5">
        <h3 className="text-[15.5px] leading-[21px] font-semibold text-[#222222] truncate">{shop.name}</h3>
        <p className="mt-1 text-[14px] leading-[19px] text-[#6A6A6A] truncate">{locationName}</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[14px] leading-[19px] text-[#6A6A6A]">
            <Clock className="w-3.5 h-3.5" strokeWidth={2.2} />
            {prep}
          </span>
          <Rating value={rating} />
        </div>
      </div>
    </Link>
  );
};

export default CanteenCard;
