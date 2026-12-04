import { EatLaysSymbol } from '../brand/ServiceIcons';

const SIZES = {
  sm: { symbol: 26, text: 'text-[21px]', gap: 'gap-1.5' },
  md: { symbol: 30, text: 'text-[24px]', gap: 'gap-1.5' },
  lg: { symbol: 38, text: 'text-[30px]', gap: 'gap-2' },
  xl: { symbol: 46, text: 'text-[37px]', gap: 'gap-2.5' },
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
      className={`inline-flex items-center select-none leading-none ${s.gap} ${className}`}
      aria-label="EatLays"
      role="img"
    >
      <EatLaysSymbol
        size={s.symbol}
        color={color}
        className="shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] group-hover:-rotate-6 group-hover:scale-105"
      />
      <span
        className={`${collapse ? 'hidden sm:inline' : 'inline'} font-display font-extrabold ${s.text} tracking-[-0.05em] leading-none`}
        style={{ color }}
      >
        eatlays
      </span>
    </span>
  );
};

export default BrandMark;
