import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { FALLBACK_FOOD_IMAGE, getKitchenVisual, getOutletHighlights } from '../../utils/foodVisuals';
import { useSavedItems } from '../../hooks/useSavedItems';
import { PhotoBadge, Rating, SaveHeart } from './CardBits';

/** Kitchen listing card — photo first, then name and rating over food court and prep time. */
const CanteenCard = ({ shop, eager = false, compactOnMobile = false }) => {
  const shopId = shop._id || shop.id;
  const isOpen = shop.isOpen !== false;
  const locationName = shop.foodCourtId?.name || shop.location || 'Campus Café';
  const highlights = getOutletHighlights(shop.name, shop.description);
  const rating = shop.rating || highlights.rating || '4.8';
  const prep = shop.prepTime ? shop.prepTime : `~${shop.estimatedPreparationTime || 10} min`;
  const { isSaved, toggle } = useSavedItems('kitchens');
  const visual = getKitchenVisual(shop, 900);

  return (
    <Link
      to={`/student/shop/${shopId}`}
      className={`group block focus-ring ${compactOnMobile ? 'rounded-[14px] sm:rounded-[20px]' : 'rounded-[20px]'}`}
    >
      <div
        className={`relative aspect-[20/19] w-full overflow-hidden bg-[#F2F2F2] ${
          compactOnMobile ? 'rounded-[14px] sm:rounded-[20px]' : 'rounded-[20px]'
        }`}
      >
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
          <PhotoBadge
            tone="dark"
            className={
              compactOnMobile
                ? 'absolute top-2 left-2 sm:top-3 sm:left-3 !h-[20px] sm:!h-[26px] !px-1.5 sm:!px-2.5 !text-[10px] sm:!text-[12.5px]'
                : 'absolute top-3 left-3'
            }
          >
            Closed now
          </PhotoBadge>
        )}
        {shopId && (
          <SaveHeart
            className={compactOnMobile ? 'absolute top-1.5 right-1.5 sm:top-3 sm:right-3' : 'absolute top-3 right-3'}
            iconClassName={compactOnMobile ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6'}
            saved={isSaved(shopId)}
            onToggle={() => toggle(shopId)}
            label={shop.name}
          />
        )}
      </div>

      <div className={compactOnMobile ? 'pt-2 sm:pt-3.5 px-0.5' : 'pt-3.5 px-0.5'}>
        <h3
          className={`font-semibold text-[#222222] truncate ${
            compactOnMobile
              ? 'text-[13.5px] sm:text-[15.5px] leading-[18px] sm:leading-[21px]'
              : 'text-[15.5px] leading-[21px]'
          }`}
        >
          {shop.name}
        </h3>
        <p
          className={`text-[#6A6A6A] truncate ${
            compactOnMobile
              ? 'mt-0.5 sm:mt-1 text-[12px] sm:text-[14px] leading-[16px] sm:leading-[19px]'
              : 'mt-1 text-[14px] leading-[19px]'
          }`}
        >
          {locationName}
        </p>
        <div
          className={`flex items-center justify-between ${
            compactOnMobile ? 'mt-1 sm:mt-2 gap-1 sm:gap-3' : 'mt-2 gap-3'
          }`}
        >
          <span
            className={`inline-flex items-center text-[#6A6A6A] whitespace-nowrap min-w-0 truncate ${
              compactOnMobile
                ? 'gap-1 sm:gap-1.5 text-[11.5px] sm:text-[14px] leading-[16px] sm:leading-[19px]'
                : 'gap-1.5 text-[14px] leading-[19px]'
            }`}
          >
            <Clock
              className={compactOnMobile ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
              strokeWidth={2.2}
            />
            {prep}
          </span>
          <Rating value={rating} compactOnMobile={compactOnMobile} />
        </div>
      </div>
    </Link>
  );
};

export default CanteenCard;
