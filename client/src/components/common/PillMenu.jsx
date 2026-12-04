import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Compact pill that tucks a single choice behind a popover.
 * `options` is [{ value, label }]; the first option is treated as the unfiltered default.
 */
const PillMenu = ({
  value,
  options,
  onChange,
  label,
  icon: Icon,
  highlightWhenSet = true,
  iconOnlyOnMobile = false,
  align = 'right',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const itemsRef = useRef([]);
  const current = options.find((o) => o.value === value) || options[0];
  const isSet = highlightWhenSet && current && current.value !== options[0]?.value;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    const idx = Math.max(0, options.findIndex((o) => o.value === value));
    itemsRef.current[idx]?.focus({ preventScroll: true });
    itemsRef.current[idx]?.scrollIntoView({ block: 'nearest' });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // Only re-run when the menu opens or closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onListKey = (e) => {
    const items = itemsRef.current.filter(Boolean);
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const menuAlignClass =
    align === 'left'
      ? 'left-0'
      : align === 'responsive'
      ? 'left-0 sm:left-auto sm:right-0'
      : 'right-0';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label ? `${label}: ${current?.label}` : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2 h-11 sm:h-10 ${Icon ? 'pl-3.5' : 'pl-4'} pr-3 rounded-full border text-[14px] font-medium transition-colors focus-ring ${
          isSet || open
            ? 'border-[#222222] bg-[#F7F7F7] text-[#222222]'
            : 'border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222]'
        }`}
      >
        {Icon && <Icon className="w-4 h-4 shrink-0" strokeWidth={2.2} />}
        <span className={`max-w-[160px] truncate ${iconOnlyOnMobile && Icon ? 'hidden sm:inline' : ''}`}>{current?.label}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#6A6A6A] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.2}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={label}
          onKeyDown={onListKey}
          className={`absolute ${menuAlignClass} top-[calc(100%+8px)] z-40 min-w-[220px] sm:min-w-[240px] max-w-[calc(100vw-2rem)] max-h-[min(360px,60vh)] overflow-y-auto overscroll-contain p-1.5 bg-white rounded-2xl border border-[#EBEBEB] shadow-[0_8px_28px_rgba(0,0,0,0.12)] animate-fade-in`}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <button
                key={o.value}
                ref={(el) => {
                  itemsRef.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-4 h-11 px-3 rounded-xl text-left text-[14.5px] transition-colors outline-none hover:bg-[#F7F7F7] focus-visible:bg-[#F3F3F3] ${
                  selected ? 'font-semibold text-[#222222]' : 'text-[#484848]'
                }`}
              >
                <span className="truncate">{o.label}</span>
                {selected && <Check className="w-4 h-4 shrink-0 text-[#222222]" strokeWidth={2.6} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PillMenu;
