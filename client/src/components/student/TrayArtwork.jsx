import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { getDishVisual } from '../../utils/foodVisuals';

/* ───────────────────── Overhead architectural empty-state art ───────────────────── */

const EmptyDineInArt = () => (
  <svg
    viewBox="0 0 280 212"
    fill="none"
    className="w-full max-w-[264px] h-auto select-none"
    aria-hidden="true"
  >
    {/* Minimalist drink coaster + glass rim outline (top-right) */}
    <circle cx="234" cy="39" r="19" stroke="#D5CFC4" strokeWidth="1.2" strokeDasharray="3 3" />
    <circle cx="234" cy="39" r="12.5" stroke="#E5E0D6" strokeWidth="1.1" />

    {/* Folded linen napkin (left) */}
    <rect x="24" y="62" width="34" height="94" rx="4" fill="#F3EFE7" stroke="#DDD7CB" strokeWidth="1.2" />
    <line x1="33" y1="62" x2="33" y2="156" stroke="#E4DFD4" strokeWidth="1.1" />

    {/* Minimalist fork resting on napkin */}
    <g stroke="#968F84" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <line x1="44" y1="75" x2="44" y2="94" />
      <line x1="48.5" y1="75" x2="48.5" y2="94" />
      <line x1="53" y1="75" x2="53" y2="94" />
      <path d="M44 94c0 4.2 2 6.8 4.5 6.8s4.5-2.6 4.5-6.8" />
      <line x1="48.5" y1="100.8" x2="48.5" y2="143" strokeWidth="1.8" />
    </g>

    {/* Overhead ceramic dining plate — architectural concentric rings */}
    <circle cx="141" cy="112" r="59.5" fill="#ECE7DD" />
    <circle cx="141" cy="109" r="59" fill="#FFFFFF" stroke="#CFC8BC" strokeWidth="1.5" />
    <circle cx="141" cy="109" r="41" fill="#F9F7F2" stroke="#E0DAD0" strokeWidth="1.2" />
    <circle cx="141" cy="109" r="39.2" stroke="#FFFFFF" strokeWidth="1" />
    {/* Crisp top-left ceramic edge glint */}
    <path d="M97 85a50 50 0 0 1 32-23" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

    {/* Minimalist dining spoon (right) */}
    <g stroke="#968F84" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="231" cy="86" rx="5.8" ry="10" fill="#F9F7F2" />
      <line x1="231" y1="96" x2="231" y2="143" strokeWidth="1.8" />
    </g>
  </svg>
);

const EmptyTakeawayArt = () => (
  <svg
    viewBox="0 0 280 212"
    fill="none"
    className="w-full max-w-[264px] h-auto select-none"
    aria-hidden="true"
  >
    {/* Quiet tray-mat dotted frame */}
    <rect
      x="26"
      y="34"
      width="228"
      height="148"
      rx="14"
      stroke="#E6E1D7"
      strokeWidth="1.15"
      strokeDasharray="4 4"
    />

    {/* Overhead folded kraft takeaway parcel */}
    <rect x="56" y="65" width="110" height="90" rx="10" fill="#E8E3D9" />
    <rect x="56" y="61" width="110" height="90" rx="10" fill="#F5F0E6" stroke="#CFC8BC" strokeWidth="1.4" />
    {/* Folded top paper flap + gusset lines */}
    <path d="M56 89h110" stroke="#D8D1C4" strokeWidth="1.25" />
    <path d="M56 72l11 17M166 72l-11 17" stroke="#E2DCD0" strokeWidth="1.15" strokeLinecap="round" />
    {/* Signature flat red paper sticker seal */}
    <circle cx="111" cy="89" r="9" fill="#FFFFFF" stroke="#DCD6CA" strokeWidth="1.1" />
    <circle cx="111" cy="89" r="5.2" fill="#E23744" />
    {/* Minimalist printed ticket lines */}
    <line x1="85" y1="116" x2="137" y2="116" stroke="#CFC8BC" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="96" y1="126" x2="126" y2="126" stroke="#DFD9CD" strokeWidth="1.6" strokeLinecap="round" />

    {/* Overhead beverage cup with minimalist lid */}
    <circle cx="206" cy="109" r="27.5" fill="#E8E3D9" />
    <circle cx="206" cy="106" r="27" fill="#FFFFFF" stroke="#CFC8BC" strokeWidth="1.4" />
    <circle cx="206" cy="106" r="20.5" fill="#F9F7F2" stroke="#E0DAD0" strokeWidth="1.15" />
    <rect x="200.5" y="88" width="11" height="3.4" rx="1.7" fill="#A69F94" />
    <circle cx="206" cy="106" r="2.3" fill="#D5CFC4" />
  </svg>
);

/* ───────────────────── Overhead plate positions on the tray deck ───────────────────── */

const PLATE_LAYOUTS = {
  1: [{ left: '50%', top: '50%', size: 112 }],
  2: [
    { left: '34%', top: '52%', size: 96 },
    { left: '68%', top: '47%', size: 92 },
  ],
  3: [
    { left: '31%', top: '54%', size: 88 },
    { left: '66%', top: '34%', size: 78 },
    { left: '69%', top: '71%', size: 76 },
  ],
  4: [
    { left: '31%', top: '35%', size: 78 },
    { left: '67%', top: '32%', size: 76 },
    { left: '34%', top: '71%', size: 76 },
    { left: '69%', top: '69%', size: 78 },
  ],
  5: [
    { left: '26%', top: '35%', size: 72 },
    { left: '56%', top: '28%', size: 70 },
    { left: '78%', top: '50%', size: 68 },
    { left: '30%', top: '71%', size: 72 },
    { left: '60%', top: '72%', size: 70 },
  ],
};

const getPlateLayout = (count) => {
  if (count <= 0) return [];
  const key = Math.min(count, 5);
  return PLATE_LAYOUTS[key];
};

/* ───────────────────── Literal Serving Tray Component ───────────────────── */

const TrayArtwork = ({
  items = [],
  menuById,
  shop,
  orderType = 'DINE_IN',
  prepTime = 10,
  cartTotal = 0,
  isDifferentShop = false,
  onIncrement,
  onDecrement,
  onClear,
}) => {
  const [hoveredId, setHoveredId] = useState(null);

  const isTakeaway = orderType === 'TAKEAWAY';
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const visiblePlates = items.slice(0, 5);
  const overflowCount = Math.max(0, items.length - visiblePlates.length);
  const positions = getPlateLayout(visiblePlates.length);

  return (
    <div className="relative">
      {/* Literal sculptural serving tray body */}
      <div className="relative rounded-[30px] bg-[#ECE8E0] border border-[#D8D2C6] px-[24px] py-[18px] shadow-[0_20px_42px_-26px_rgba(34,28,22,0.24),0_1px_2px_rgba(34,28,22,0.06),inset_0_1px_0_rgba(255,255,255,0.65)]">
        {/* Symmetrical carved left grip handle cutout (white canvas peeks through) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[7px] top-1/2 -translate-y-1/2 w-[9px] h-[68px] rounded-full bg-white border border-[#C9C2B5] shadow-[inset_0_1.5px_3px_rgba(34,28,22,0.12)]"
        />
        {/* Symmetrical carved right grip handle cutout */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[7px] top-1/2 -translate-y-1/2 w-[9px] h-[68px] rounded-full bg-white border border-[#C9C2B5] shadow-[inset_0_1.5px_3px_rgba(34,28,22,0.12)]"
        />

        {/* Recessed inner tray bed — pure whitespace & surface rhythm, zero divider lines */}
        <div className="relative rounded-[18px] bg-white border border-[#DDD7CB] shadow-[inset_0_2px_6px_rgba(34,28,22,0.055)] overflow-hidden">
          {/* Minimal tray-liner registration header */}
          <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[#857F76] tabular-nums">
              {isTakeaway ? 'Takeaway' : 'Dine in'} · ~{prepTime}m
            </span>
            {totalCount > 0 && (
              <div className="flex items-center gap-2.5">
                <span className="text-[11.5px] font-semibold text-[#222222] tabular-nums">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
                {onClear && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="text-[11.5px] font-medium text-[#857F76] hover:text-[#222222] transition-colors focus-ring rounded"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {items.length === 0 ? (
            /* Empty tray still-life */
            <div className="px-4 pt-4 pb-7 flex flex-col items-center">
              <div className="w-full flex items-center justify-center">
                {isTakeaway ? <EmptyTakeawayArt /> : <EmptyDineInArt />}
              </div>
              <p className="mt-1 text-[13.5px] font-medium text-[#7D776E] tracking-[-0.01em]">
                Empty tray
              </p>
            </div>
          ) : (
            /* Populated tray: overhead plated dishes on recessed mat + airy order chit */
            <>
              {/* Overhead plated dish mat */}
              <div className="relative mx-3 mt-1 h-[186px] rounded-[14px] bg-[#FAF8F4] overflow-hidden select-none">
                {/* Quiet side cutlery silhouettes on the dining mat */}
                {!isTakeaway && (
                  <svg
                    viewBox="0 0 300 186"
                    fill="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <g stroke="#C6BFB2" strokeWidth="1.25" strokeLinecap="round" opacity="0.85">
                      <line x1="20" y1="64" x2="20" y2="78" />
                      <line x1="23.5" y1="64" x2="23.5" y2="78" />
                      <line x1="27" y1="64" x2="27" y2="78" />
                      <path d="M20 78c0 3 1.5 5 3.5 5s3.5-2 3.5-5" />
                      <line x1="23.5" y1="83" x2="23.5" y2="120" strokeWidth="1.55" />
                    </g>
                    <g stroke="#C6BFB2" strokeWidth="1.25" strokeLinecap="round" opacity="0.85">
                      <ellipse cx="277" cy="74" rx="4.5" ry="7.5" />
                      <line x1="277" y1="81.5" x2="277" y2="120" strokeWidth="1.55" />
                    </g>
                  </svg>
                )}

                {/* Plated ceramic dishes (Dine in) or bento containers (Takeaway) */}
                <AnimatePresence initial={false}>
                  {visiblePlates.map((item, idx) => {
                    const pos = positions[idx];
                    const menuMatch = menuById?.get(item.menuItemId);
                    const visual = getDishVisual(
                      menuMatch ? (menuMatch.shop ? menuMatch : { ...menuMatch, shop }) : { _id: item.menuItemId, name: item.name, shop },
                      320
                    );
                    const isHighlighted = hoveredId === item.menuItemId;

                    return (
                      <motion.div
                        key={item.menuItemId}
                        layout
                        initial={{ opacity: 0, scale: 0.72, y: 10 }}
                        animate={{
                          opacity: 1,
                          scale: isHighlighted ? 1.07 : 1,
                          y: isHighlighted ? -2 : 0,
                        }}
                        exit={{ opacity: 0, scale: 0.72 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        onMouseEnter={() => setHoveredId(item.menuItemId)}
                        onMouseLeave={() => setHoveredId(null)}
                        title={`${item.name} × ${item.quantity}`}
                        style={{
                          left: pos.left,
                          top: pos.top,
                          width: pos.size,
                          height: pos.size,
                          marginLeft: -pos.size / 2,
                          marginTop: -pos.size / 2,
                          zIndex: isHighlighted ? 20 : idx + 1,
                        }}
                        className={`absolute cursor-default p-[4.5px] border transition-[border-radius,border-color,background-color,box-shadow] duration-300 ${
                          isTakeaway
                            ? 'rounded-[14px] bg-[#FAF8F4]'
                            : 'rounded-full bg-white'
                        } ${
                          isHighlighted
                            ? 'border-[#222222] shadow-[0_10px_22px_-8px_rgba(34,28,22,0.28)]'
                            : isTakeaway
                            ? 'border-[#D5CEC1] shadow-[0_6px_16px_-6px_rgba(34,28,22,0.2),0_1px_2px_rgba(34,28,22,0.06)]'
                            : 'border-[#DDD7CB] shadow-[0_6px_16px_-6px_rgba(34,28,22,0.2),0_1px_2px_rgba(34,28,22,0.06)]'
                        }`}
                      >
                        <div
                          className={`w-full h-full overflow-hidden bg-[#F3F1EC] ring-1 ring-inset ring-black/[0.06] transition-[border-radius] duration-300 ${
                            isTakeaway ? 'rounded-[10px]' : 'rounded-full'
                          }`}
                        >
                          <img
                            src={visual.src}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = visual.fallback;
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {item.quantity > 1 && (
                          <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#222222] text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                            ×{item.quantity}
                          </span>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {overflowCount > 0 && (
                  <span className="absolute bottom-2.5 right-3 h-6 px-2 rounded-full bg-white border border-[#DDD7CB] text-[11px] font-semibold text-[#6A6A6A] flex items-center tabular-nums">
                    +{overflowCount} more
                  </span>
                )}
              </div>

              {isDifferentShop && (
                <p className="mx-4 mt-3 px-3 py-1.5 rounded-lg bg-[#F7F7F7] text-[12px] text-[#6A6A6A]">
                  Items from another kitchen
                </p>
              )}

              {/* Breathable itemized list — no horizontal lines */}
              <ul className="px-4 pt-3 pb-1 max-h-[208px] overflow-y-auto space-y-2.5">
                {items.map((item) => {
                  const isHighlighted = hoveredId === item.menuItemId;
                  return (
                    <li
                      key={item.menuItemId}
                      onMouseEnter={() => setHoveredId(item.menuItemId)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`flex items-center justify-between gap-2.5 py-0.5 rounded-lg transition-colors ${
                        isHighlighted ? 'text-[#222222]' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-medium text-[#222222] leading-snug truncate">
                          {item.name}
                        </p>
                      </div>

                      <div className="inline-flex items-center h-7 rounded-full bg-[#F4F2EE] shrink-0">
                        <button
                          type="button"
                          onClick={() => onDecrement(item)}
                          aria-label={`Remove one ${item.name}`}
                          className="w-7 h-7 rounded-full hover:bg-white text-[#222222] flex items-center justify-center transition-colors focus-ring"
                        >
                          <Minus className="w-3 h-3" strokeWidth={2.5} />
                        </button>
                        <span className="min-w-[16px] text-center text-[12.5px] font-semibold text-[#222222] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item)}
                          aria-label={`Add one more ${item.name}`}
                          className="w-7 h-7 rounded-full hover:bg-white text-[#222222] flex items-center justify-center transition-colors focus-ring"
                        >
                          <Plus className="w-3 h-3" strokeWidth={2.5} />
                        </button>
                      </div>

                      <span className="w-[46px] text-right text-[13.5px] font-semibold text-[#222222] tabular-nums shrink-0">
                        ₹{item.subtotal}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Total + Checkout */}
              <div className="px-4 pt-4 pb-4 bg-white">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13.5px] font-medium text-[#6A6A6A]">Total</span>
                  <span className="text-[21px] font-bold tracking-[-0.025em] text-[#222222] tabular-nums">
                    ₹{cartTotal}
                  </span>
                </div>

                <Link
                  to="/student/cart"
                  className="group mt-3.5 w-full h-11 inline-flex items-center justify-center gap-2 rounded-full bg-[#E23744] hover:bg-[#C81E2E] active:scale-[0.985] text-white text-[14.5px] font-semibold transition-all focus-ring"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.2} />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrayArtwork;
