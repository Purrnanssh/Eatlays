import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus, Zap } from 'lucide-react';
import { DineInIcon, MinuteManIcon, TakeawayIcon } from '../brand/ServiceIcons';
import { setOrderPreference } from '../../utils/orderPreference';
import {
  PACKSHOT_FALLBACK,
  cleanProductTitle,
  getProductPricing,
} from '../../utils/minutemanCatalogMeta';

/* ───────────────────────────── Three ways to order ───────────────────────────── */

const WAYS = [
  { key: 'dine', Icon: DineInIcon, title: 'Dine in', caption: 'Eat it hot at the canteen', to: '/student/shops', pref: 'DINE_IN', tint: '#FFF3EE' },
  { key: 'takeaway', Icon: TakeawayIcon, title: 'Takeaway', caption: 'Skip the queue', to: '/student/shops', pref: 'TAKEAWAY', tint: '#FFF7E6' },
  { key: 'delivery', Icon: MinuteManIcon, title: 'Grocery delivery', caption: 'Minute Man, to your room', to: '/minuteman', pref: null, tint: '#EDF6F0' },
];

export const ServiceTrio = () => (
  <section aria-labelledby="home-title" className="pt-6 sm:pt-16 pb-4 sm:pb-10">
    <h1
      id="home-title"
      className="text-[28px] min-[390px]:text-[32px] sm:text-[44px] font-bold tracking-[-0.04em] leading-[1.06] text-[#222222] max-w-[620px] text-balance"
    >
      Dine in, take away, or get groceries delivered.
    </h1>

    <div className="mt-6 sm:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
      {WAYS.map((way, i) => (
        <Link
          key={way.key}
          to={way.to}
          onClick={() => way.pref && setOrderPreference(way.pref)}
          style={{ backgroundColor: way.tint, animationDelay: `${i * 60}ms` }}
          className="group rounded-[24px] sm:rounded-[28px] focus-ring animate-rise-in transition-transform duration-300 ease-airy hover:-translate-y-0.5 active:scale-[0.99] flex items-center gap-3.5 sm:gap-0 p-3.5 pr-4 sm:flex-col sm:items-stretch sm:justify-between sm:p-7 sm:min-h-[248px]"
        >
          <span className="shrink-0 transition-transform duration-500 ease-airy group-hover:scale-[1.06] group-hover:-rotate-3 sm:self-start">
            <way.Icon size={56} className="sm:hidden" />
            <way.Icon size={96} className="hidden sm:block" />
          </span>

          <span className="flex-1 sm:flex-none flex items-center sm:items-end justify-between gap-3 min-w-0">
            <span className="min-w-0">
              <span className="block text-[17.5px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#222222] leading-tight">
                {way.title}
              </span>
              <span className="block mt-0.5 text-[13.5px] sm:text-[14px] text-[#6A6A6A] truncate">{way.caption}</span>
            </span>
            <span className="shrink-0 w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors duration-500 ease-in-out group-hover:bg-[#222222] group-hover:text-white">
              <ArrowRight className="w-[18px] h-[18px] transition-transform duration-500 ease-in-out group-hover:translate-x-0.5" strokeWidth={2.2} />
            </span>
          </span>
        </Link>
      ))}
    </div>
  </section>
);

/* ───────────────────────────── Shelf (carousel row) ───────────────────────────── */

const ArrowButton = ({ dir, disabled, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={dir < 0 ? 'Previous' : 'Next'}
    className="w-9 h-9 rounded-full border border-[#EBEBEB] bg-white hover:border-[#222222] flex items-center justify-center transition-colors disabled:opacity-30 disabled:hover:border-[#EBEBEB] disabled:cursor-not-allowed"
  >
    {dir < 0 ? <ChevronLeft className="w-4 h-4" strokeWidth={2.6} /> : <ChevronRight className="w-4 h-4" strokeWidth={2.6} />}
  </button>
);

const DEFAULT_ITEM_WIDTH =
  'w-[68%] min-[400px]:w-[64%] sm:w-[calc((100%-40px)/3)] lg:w-[calc((100%-72px)/4)] xl:w-[calc((100%-96px)/5)]';

export const Shelf = ({ title, to, children, itemClassName = DEFAULT_ITEM_WIDTH, id }) => {
  const scroller = useRef(null);
  const [edges, setEdges] = useState({ prev: false, next: false });
  const count = Children.count(children);

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      prev: el.scrollLeft > 4,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [update, count]);

  const page = (dir) => {
    const el = scroller.current;
    if (!el) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (el.clientWidth + gap), behavior: 'smooth' });
  };

  const heading = (
    <>
      {title}
      {to && (
        <ChevronRight
          className="w-5 h-5 mt-[3px] transition-transform duration-300 group-hover:translate-x-0.5"
          strokeWidth={2.6}
        />
      )}
    </>
  );

  return (
    <section id={id} className="py-6 sm:py-12">
      <div className="flex items-center justify-between gap-4 mb-3.5 sm:mb-6">
        <div className="min-w-0">
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#222222] leading-tight">
            {to ? (
              <Link to={to} className="group inline-flex items-center min-h-[44px] py-1 gap-0.5 rounded-md focus-ring">
                {heading}
              </Link>
            ) : (
              heading
            )}
          </h2>
        </div>
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <ArrowButton dir={-1} disabled={!edges.prev} onClick={() => page(-1)} />
          <ArrowButton dir={1} disabled={!edges.next} onClick={() => page(1)} />
        </div>
      </div>

      <div
        ref={scroller}
        className="flex gap-3.5 sm:gap-5 lg:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-none -mx-4 px-4 scroll-px-4 sm:-mx-8 sm:px-8 sm:scroll-px-8 lg:mx-0 lg:px-0 lg:scroll-px-0 pb-1"
      >
        {Children.map(children, (child) =>
          child ? <div className={`snap-start shrink-0 ${itemClassName}`}>{child}</div> : null
        )}
      </div>
    </section>
  );
};

/* ───────────────────────────── Grocery card ───────────────────────────── */

export const GroceryCard = ({ product, inCartQty = 0, onOpen, onAdd, onUpdateQty }) => {
  const title = cleanProductTitle(product.name, product.packageSize);
  const pricing = getProductPricing(product);
  const eyebrow = [product.brand, product.packageSize].filter(Boolean).join(' · ');
  const eta = product.deliveryEta || '10 mins';
  const canAdd = Boolean(onAdd && product._id && (product.availableStock === undefined || product.availableStock > 0));

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={() => onOpen?.(product, title)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen?.(product, title);
        }
      }}
      aria-label={`${title}, ₹${pricing.priceFormatted}`}
      className="group cursor-pointer flex flex-col h-full rounded-[20px] bg-white border border-[#F0EEEA] hover:border-[#E6E2DC] transition-colors duration-300 ease-airy overflow-hidden focus-ring"
    >
      <div className="relative aspect-[1/0.94] bg-gradient-to-b from-[#FBFAF8] to-[#F4F2ED] border-b border-[#F3F0EB] p-3.5 sm:p-4 overflow-hidden">
        <img
          src={product.image || PACKSHOT_FALLBACK}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-[12px] object-contain mix-blend-multiply drop-shadow-[0_8px_14px_rgba(31,27,24,0.08)] transition-transform duration-700 ease-airy group-hover:scale-[1.025]"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = PACKSHOT_FALLBACK;
          }}
        />

        {pricing.hasDiscount && pricing.discountPercent >= 5 && (
          <span
            className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
              pricing.discountPercent >= 25
                ? 'bg-[#222222] text-white'
                : 'bg-[#FFF1F2] text-[#C81E2E] border border-[#FFD6DA]'
            }`}
          >
            {pricing.discountPercent}% OFF
          </span>
        )}

        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-[#ECE8E1] text-[10.5px] font-semibold text-[#5C554F]">
          <Zap className="w-2.5 h-2.5 text-[#E23744] fill-[#E23744]" />
          {eta.toUpperCase()}
        </span>
      </div>

      <div className="flex flex-col flex-1 p-3 sm:p-3.5">
        {eyebrow && (
          <p className="text-[11.5px] font-medium text-[#7A736D] truncate">{eyebrow}</p>
        )}
        <h3 className="mt-1 text-[14px] leading-[1.3] font-semibold text-[#1F1B18] line-clamp-2 min-h-[2.6em]">
          {title}
        </h3>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
            <span className="text-[15.5px] font-bold text-[#1F1B18] tabular-nums leading-none">
              ₹{pricing.priceFormatted}
            </span>
            {pricing.hasDiscount && (
              <span className="text-[12px] text-[#9A938C] line-through tabular-nums leading-none">
                ₹{pricing.mrpFormatted}
              </span>
            )}
          </div>

          {canAdd && (
            <div className="shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              {inCartQty > 0 ? (
                <div className="inline-flex items-center h-10 sm:h-9 rounded-full bg-[#E23744] text-white shadow-[0_4px_12px_rgba(226,55,68,0.26)]">
                  <button
                    type="button"
                    aria-label={`Remove one ${title}`}
                    onClick={() => onUpdateQty?.(product._id, inCartQty - 1)}
                    className="w-8 h-10 sm:w-8 sm:h-9 rounded-l-full flex items-center justify-center hover:bg-black/10 transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </button>
                  <span className="min-w-[18px] text-center text-[13px] font-bold tabular-nums">
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one more ${title}`}
                    onClick={() => onUpdateQty?.(product._id, inCartQty + 1)}
                    className="w-8 h-10 sm:w-8 sm:h-9 rounded-r-full flex items-center justify-center hover:bg-black/10 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={`Add ${title} to Minute Man bag`}
                  onClick={() => onAdd(product, 1)}
                  className="h-10 sm:h-9 px-4 rounded-full border border-[#E23744]/30 bg-[#FFF5F5] text-[#E23744] hover:bg-[#FFECEE] hover:border-[#E23744]/50 text-[12.5px] font-bold tracking-[0.02em] active:scale-[0.97] transition-colors duration-200 focus-ring"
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
