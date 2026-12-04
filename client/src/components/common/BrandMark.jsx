import { EatLaysSymbol } from '../brand/ServiceIcons';

const SIZES = {
  sm: { symbol: 25, text: 'text-[21px]', gap: 'gap-1.5', symbolOffset: '-translate-y-[2.5px]', textOffset: '-translate-y-[0.5px]' },
  md: { symbol: 29, text: 'text-[24px]', gap: 'gap-1.5', symbolOffset: '-translate-y-[3px]', textOffset: '-translate-y-[1px]' },
  lg: { symbol: 36, text: 'text-[30px]', gap: 'gap-2', symbolOffset: '-translate-y-[3.5px]', textOffset: '-translate-y-[1px]' },
  xl: { symbol: 44, text: 'text-[37px]', gap: 'gap-2.5', symbolOffset: '-translate-y-[4.5px]', textOffset: '-translate-y-[1.5px]' },
};

/**
 * EatLays lockup — the steaming-bowl symbol plus a lowercase wordmark.
 * `collapse` hides the wordmark below the sm breakpoint so the symbol can
 * stand alone in tight mobile headers.
 */
const BrandMark = ({ size = 'md', theme = 'light', collapse = false, className = '' }) => {
  const s = SIZES[size] || SIZES.md;
  const color = theme === 'dark' ? '#FFFFFF' : '#E23744';

  return (
    <span
      className={`group/brand inline-flex items-center select-none leading-none ${s.gap} ${className}`}
      aria-label="EatLays"
      role="img"
    >
      <EatLaysSymbol
        size={s.symbol}
        color={color}
        className={`shrink-0 origin-center -rotate-6 ${s.symbolOffset} will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] group-hover/brand:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover/brand:scale-100`}
      />
      <span
        className={`${collapse ? 'hidden sm:inline' : 'inline'} ${s.textOffset} font-display font-extrabold ${s.text} tracking-[-0.05em] leading-none`}
        style={{ color }}
      >
        eatlays
      </span>
    </span>
  );
};

export default BrandMark;
