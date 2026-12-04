import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { SERVICES } from './searchConfig';
import { fetchShops } from '../../utils/shopsCache';
import { prefetchMinuteMan } from '../../utils/minutemanCache';

/**
 * Kitchens / Minute Man switch: a soft grey track whose two halves lead to each service.
 *
 * - On a service's own pages (`active` set) a white thumb sits under that service and
 *   slides across when you move to the other one.
 * - On the homepage (`active` null) both services are on offer, so neither is selected:
 *   both read at full strength and the thumb appears under whichever one you hover.
 */
const ServiceSwitch = ({ active, block = false, className = '' }) => {
  const activeIndex = SERVICES.findIndex((s) => s.key === active);
  const hasActive = activeIndex >= 0;
  const prevActiveRef = useRef(active);
  // Only slide across when switching between two active services; when coming from
  // Home (`null`), snap the thumb into place under the chosen tab and fade in cleanly.
  const shouldSlide = Boolean(prevActiveRef.current && active);

  useEffect(() => {
    prevActiveRef.current = active;
  }, [active]);

  const warmService = (key) => {
    if (key === 'minuteman') prefetchMinuteMan();
    else if (key === 'kitchens') fetchShops();
  };

  return (
    <nav
      aria-label="EatLays services"
      className={`relative grid grid-cols-2 p-1 rounded-full bg-[#F3F3F3] ${block ? 'w-full' : 'w-[296px]'} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_rgba(0,0,0,0.06)] ${
          shouldSlide ? 'transition-[transform,opacity] duration-300 ease-airy' : 'transition-opacity duration-200'
        } ${hasActive ? 'opacity-100' : 'opacity-0'}`}
        style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }}
      />

      {SERVICES.map((service) => {
        const isActive = active === service.key;
        const muted = hasActive && !isActive;

        const tone = isActive
          ? 'text-[#222222] font-semibold'
          : muted
            ? 'text-[#717171] font-medium hover:text-[#222222]'
            : 'text-[#222222] font-medium hover:bg-white hover:shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_rgba(0,0,0,0.06)]';

        return (
          <Link
            key={service.key}
            to={service.to}
            onMouseEnter={() => warmService(service.key)}
            onFocus={() => warmService(service.key)}
            aria-current={isActive ? 'page' : undefined}
            className={`group relative z-[1] flex items-center justify-center gap-1.5 sm:gap-2 h-11 md:h-10 px-2 sm:pl-1.5 sm:pr-4 rounded-full text-[14px] whitespace-nowrap transition-[color,background-color,box-shadow] duration-300 ease-airy focus-ring ${tone}`}
          >
            <service.Icon
              size={28}
              className={`transition-[transform,opacity] duration-300 ease-airy ${
                muted ? 'scale-90 opacity-80 group-hover:opacity-100' : 'scale-100 group-hover:scale-105'
              }`}
            />
            {service.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default ServiceSwitch;
