import { useState } from 'react';
import { Heart, Star } from 'lucide-react';

/** Indian veg / non-veg indicator */
export const VegMark = ({ isVeg = true, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center w-[13px] h-[13px] rounded-[3px] border-[1.5px] shrink-0 bg-white ${
      isVeg ? 'border-[#16A34A]' : 'border-[#C81E2E]'
    } ${className}`}
    title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    role="img"
  >
    <span className={`w-[6px] h-[6px] rounded-full ${isVeg ? 'bg-[#16A34A]' : 'bg-[#C81E2E]'}`} />
  </span>
);

/** Floating white pill on card photography, e.g. "Campus favourite" */
export const PhotoBadge = ({ children, tone = 'light', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 h-[26px] px-2.5 max-w-[calc(100%-64px)] rounded-full text-[12.5px] font-semibold leading-none whitespace-nowrap overflow-hidden text-ellipsis shadow-[0_2px_6px_rgba(0,0,0,0.14)] ${
      tone === 'dark' ? 'bg-[#222222] text-white' : 'bg-white/95 text-[#222222] backdrop-blur-sm'
    } ${className}`}
  >
    {children}
  </span>
);

/** Save heart — translucent fill, white outline, pops when toggled */
export const SaveHeart = ({ saved, onToggle, label = 'Save', className = '', iconClassName = 'w-6 h-6' }) => {
  const [pop, setPop] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from saved` : `Save ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle?.();
        setPop((n) => n + 1);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={`group/heart w-11 h-11 -m-2 flex items-center justify-center rounded-full focus-ring ${className}`}
    >
      <span key={pop} className={`inline-flex transition-transform duration-200 group-hover/heart:scale-110 ${pop ? 'animate-heart-pop' : ''}`}>
        <Heart
          className={`${iconClassName} drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]`}
          fill={saved ? '#E23744' : 'rgba(0,0,0,0.45)'}
          stroke="#FFFFFF"
          strokeWidth={2}
        />
      </span>
    </button>
  );
};

export const Rating = ({ value, className = '', compactOnMobile = false }) =>
  value ? (
    <span
      className={`inline-flex items-center text-[#222222] tabular-nums shrink-0 ${
        compactOnMobile ? 'gap-0.5 sm:gap-1 text-[11.5px] sm:text-[14px]' : 'gap-1 text-[14px]'
      } ${className}`}
    >
      <Star
        className={`${compactOnMobile ? 'w-2.5 h-2.5 sm:w-3 sm:h-3' : 'w-3 h-3'} fill-[#222222] text-[#222222]`}
      />
      {value}
    </span>
  ) : null;
