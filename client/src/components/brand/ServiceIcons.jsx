import { useId } from 'react';

/**
 * EatLays dimensional service icons.
 * Hand-built SVG illustrations with soft lighting, used for the service tabs
 * (Kitchens / Minute Man) and the three ways to order (Dine in / Takeaway / Delivery).
 * Each instance gets its own gradient ids so icons can repeat on one page.
 */
const useSvgIds = (...names) => {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return names.reduce((acc, name) => {
    acc[name] = `${base}-${name}`;
    return acc;
  }, {});
};

const GroundShadow = ({ id, cx = 32, cy = 57, rx = 18, ry = 3.4 }) => (
  <>
    <defs>
      <radialGradient id={id} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
  </>
);

/* ─────────────────────────────  KITCHENS — steaming noodle bowl  ───────────────────────────── */
export const KitchensIcon = ({ size = 48, className = '', title }) => {
  const id = useSvgIds('shadow', 'bowl', 'noodle', 'wood', 'steam', 'inner');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={id.bowl} x1="10" y1="30" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF7D6E" />
          <stop offset="0.45" stopColor="#E8404B" />
          <stop offset="1" stopColor="#A9172A" />
        </linearGradient>
        <linearGradient id={id.inner} x1="32" y1="23" x2="32" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5E0C17" />
          <stop offset="1" stopColor="#8E1624" />
        </linearGradient>
        <linearGradient id={id.noodle} x1="14" y1="27" x2="50" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE3A3" />
          <stop offset="1" stopColor="#F2B24A" />
        </linearGradient>
        <linearGradient id={id.wood} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F6D7A6" />
          <stop offset="1" stopColor="#C68A47" />
        </linearGradient>
        <linearGradient id={id.steam} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#BDBDBD" stopOpacity="0.95" />
          <stop offset="1" stopColor="#BDBDBD" stopOpacity="0" />
        </linearGradient>
      </defs>

      <GroundShadow id={id.shadow} rx={17} />

      {/* steam */}
      <g stroke={`url(#${id.steam})`} strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M21 21c-2.2-2.4 2.2-4.6 0-7s2.2-4.6 0-7" />
        <path d="M28.5 20c-1.8-2 1.8-3.8 0-5.8s1.8-3.8 0-5.8" />
      </g>

      {/* foot */}
      <path d="M23.5 49h17l-1.6 5.2a2 2 0 0 1-1.9 1.4H27a2 2 0 0 1-1.9-1.4z" fill="#8E1524" />

      {/* bowl interior + noodles */}
      <ellipse cx="32" cy="30" rx="22.5" ry="7" fill={`url(#${id.inner})`} />
      <ellipse cx="32" cy="30.6" rx="19.6" ry="5.3" fill={`url(#${id.noodle})`} />
      <g stroke="#E39A2D" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.9">
        <path d="M15.5 31c2.4-1.6 4.8 1.6 7.2 0s4.8 1.6 7.2 0 4.8 1.6 7.2 0 4.8 1.6 7.2 0" />
        <path d="M19 33.6c2-1.3 4 1.3 6 0s4 1.3 6 0 4 1.3 6 0 4 1.3 6 0" />
      </g>

      {/* nori + egg + scallions */}
      <path d="M15.6 30.2 17 21.8l6 1.1-1.1 7.6z" fill="#2F3F2C" />
      <path d="M17 21.8l6 1.1-.3 2.1-6-1z" fill="#45593F" />
      <ellipse cx="25.2" cy="29.4" rx="4.6" ry="2.8" fill="#FFFFFF" />
      <ellipse cx="25.6" cy="29.5" rx="2.2" ry="1.45" fill="#FFB020" />
      <circle cx="32.6" cy="31.6" r="1" fill="#4CAF50" />
      <circle cx="35.4" cy="28.6" r="0.9" fill="#66BB6A" />
      <circle cx="38.8" cy="31.4" r="1" fill="#43A047" />
      <circle cx="31" cy="28.4" r="0.8" fill="#66BB6A" />

      {/* chopsticks */}
      <path d="M48.6 6.5 35.2 31" stroke={`url(#${id.wood})`} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M53.4 9.4 38.6 32" stroke={`url(#${id.wood})`} strokeWidth="2.6" strokeLinecap="round" />

      {/* bowl body */}
      <path
        d="M9.5 30.4h45c0 12.2-9.6 21.6-22.5 21.6S9.5 42.6 9.5 30.4z"
        fill={`url(#${id.bowl})`}
      />
      <path d="M9.5 30.4c1.6 3.4 11 5.8 22.5 5.8s20.9-2.4 22.5-5.8" stroke="#FF9A8E" strokeWidth="1.3" fill="none" />
      <path d="M13.6 39.6c5 2.6 31.8 2.6 36.8 0" stroke="#FFE3D6" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="0.1 3.4" opacity="0.85" />
      <path d="M14.8 35.8c1 5.4 4.6 10 9.6 12.6" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
};

/* ─────────────────────────────  MINUTE MAN — express grocery crate  ───────────────────────────── */
export const MinuteManIcon = ({ size = 48, className = '', title }) => {
  const id = useSvgIds('shadow', 'crate', 'rim', 'chips', 'carton', 'leaf', 'badge');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={id.crate} x1="10" y1="34" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC15A" />
          <stop offset="0.55" stopColor="#FF9F1C" />
          <stop offset="1" stopColor="#E07800" />
        </linearGradient>
        <linearGradient id={id.rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD27E" />
          <stop offset="1" stopColor="#F08C00" />
        </linearGradient>
        <linearGradient id={id.chips} x1="12" y1="10" x2="28" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE680" />
          <stop offset="1" stopColor="#F4B400" />
        </linearGradient>
        <linearGradient id={id.carton} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DCE3EC" />
        </linearGradient>
        <linearGradient id={id.leaf} x1="40" y1="12" x2="54" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8BD46A" />
          <stop offset="1" stopColor="#2E8B3E" />
        </linearGradient>
        <linearGradient id={id.badge} x1="42" y1="40" x2="58" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF5A64" />
          <stop offset="1" stopColor="#C81E2E" />
        </linearGradient>
      </defs>

      <GroundShadow id={id.shadow} rx={20} />

      {/* greens */}
      <path d="M44 31c-4-1.6-5.6-6.6-3-10.4 1-4.8 6-7.4 10.2-5 4.4.4 6.6 5.6 4.4 9.4-.2 4.2-4.4 7.4-8.4 6.4z" fill={`url(#${id.leaf})`} />
      <path d="M46.6 30.4c.4-4.2 1.6-8 4-11" stroke="#1F6B2D" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M44.6 21.6c1.8.2 3.4 1.2 4.4 2.6" stroke="#C9F0B2" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />

      {/* milk carton */}
      <path d="M29 17.5h11v14H29z" fill={`url(#${id.carton})`} />
      <path d="M29 17.5 31.4 12h6.2l2.4 5.5z" fill="#E8EDF4" />
      <path d="M31.4 12h6.2v-2.2a.8.8 0 0 0-.8-.8h-4.6a.8.8 0 0 0-.8.8z" fill="#CBD5E1" />
      <path d="M29 21.5h11v5.4H29z" fill="#2F6FED" />
      <circle cx="34.5" cy="24.2" r="1.5" fill="#FFFFFF" />

      {/* chips packet */}
      <path
        d="M13.2 12.6c3.6-1.8 9.4-2.4 13.2-.6l-1 21.4c-3.4 1.4-8.4 1.4-11.6 0z"
        fill={`url(#${id.chips})`}
        transform="rotate(-10 20 22)"
      />
      <g transform="rotate(-10 20 22)">
        <path d="M13.2 12.6c3.6-1.8 9.4-2.4 13.2-.6" stroke="#E0A100" strokeWidth="1.2" strokeDasharray="1 1.2" />
        <rect x="14.8" y="18.6" width="10" height="5.8" rx="2.9" fill="#E23744" />
        <path d="M16.8 21.8c1-1 2-1 3 0s2 1 3 0" stroke="#FFE680" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        <path d="M15 16c.6 3 .6 9 0 13" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* crate body */}
      <path
        d="M10.5 34h43l-4 16.6a3.4 3.4 0 0 1-3.3 2.6H17.8a3.4 3.4 0 0 1-3.3-2.6z"
        fill={`url(#${id.crate})`}
      />
      <g fill="#C96A00" opacity="0.5">
        <rect x="19" y="39" width="3.6" height="9.6" rx="1.8" />
        <rect x="26.4" y="39" width="3.6" height="9.6" rx="1.8" />
        <rect x="33.8" y="39" width="3.6" height="9.6" rx="1.8" />
        <rect x="41.2" y="39" width="3.6" height="9.6" rx="1.8" />
      </g>

      {/* crate rim */}
      <rect x="7.5" y="29.5" width="49" height="6.4" rx="3.2" fill={`url(#${id.rim})`} />
      <path d="M11 31.2h34" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />

      {/* express badge */}
      <circle cx="50" cy="48" r="9.6" fill="#FFFFFF" />
      <circle cx="50" cy="48" r="7.8" fill={`url(#${id.badge})`} />
      <path d="M51.4 42.4 46.8 49h3.4l-1.2 5 4.8-6.8h-3.4z" fill="#FFFFFF" />
    </svg>
  );
};

/* ─────────────────────────────  DINE IN — campus thali  ───────────────────────────── */
export const DineInIcon = ({ size = 48, className = '' }) => {
  const id = useSvgIds('shadow', 'plate', 'well', 'katori', 'roti');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id.plate} x1="6" y1="26" x2="58" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FAFBFC" />
          <stop offset="1" stopColor="#B9BFC7" />
        </linearGradient>
        <linearGradient id={id.well} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D5D9DF" />
          <stop offset="1" stopColor="#EEF0F3" />
        </linearGradient>
        <linearGradient id={id.katori} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F2F4F6" />
          <stop offset="1" stopColor="#A9B0B9" />
        </linearGradient>
        <radialGradient id={id.roti} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#F7D08A" />
          <stop offset="1" stopColor="#D99A4E" />
        </radialGradient>
      </defs>

      <GroundShadow id={id.shadow} cy={54} rx={26} ry={3.6} />

      {/* plate */}
      <ellipse cx="32" cy="40" rx="27" ry="13.5" fill="#A7AEB7" />
      <ellipse cx="32" cy="38.6" rx="27" ry="13.2" fill={`url(#${id.plate})`} />
      <ellipse cx="32" cy="38.6" rx="22.6" ry="10.4" fill={`url(#${id.well})`} />

      {/* katoris */}
      {[
        { cx: 21, cy: 33.4, fill: '#F6B23C', top: '#FFD27A' },
        { cx: 33.6, cy: 31, fill: '#5FA83A', top: '#86C95B' },
        { cx: 45.4, cy: 34.2, fill: '#C8452F', top: '#E2664D' },
      ].map((k) => (
        <g key={k.cx}>
          <path
            d={`M${k.cx - 6} ${k.cy}v2.6c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9V${k.cy}`}
            fill={`url(#${id.katori})`}
          />
          <ellipse cx={k.cx} cy={k.cy} rx="6" ry="2.5" fill="#E3E7EC" />
          <ellipse cx={k.cx} cy={k.cy + 0.2} rx="5" ry="1.9" fill={k.fill} />
          <ellipse cx={k.cx - 1.4} cy={k.cy - 0.3} rx="2" ry="0.6" fill={k.top} opacity="0.9" />
        </g>
      ))}

      {/* rice */}
      <path d="M14.2 43.6c0-4 3.6-6.4 8-6.4s8 2.4 8 6.4c-2.6 1.2-13.4 1.2-16 0z" fill="#FFFFFF" />
      <path d="M16.4 41.2c1.4-1.8 3.4-2.6 5.6-2.6" stroke="#E6E6E6" strokeWidth="1" strokeLinecap="round" />
      <g fill="#E8E8E8">
        <ellipse cx="19.6" cy="42" rx="0.9" ry="0.45" />
        <ellipse cx="24" cy="40.6" rx="0.9" ry="0.45" />
        <ellipse cx="26.4" cy="42.6" rx="0.9" ry="0.45" />
      </g>

      {/* roti */}
      <ellipse cx="41.6" cy="43.4" rx="10" ry="4.6" fill="#C98A3F" />
      <ellipse cx="41.6" cy="42.6" rx="10" ry="4.5" fill={`url(#${id.roti})`} />
      <g fill="#A8692A" opacity="0.7">
        <ellipse cx="38" cy="42" rx="1.2" ry="0.6" />
        <ellipse cx="43.6" cy="41.2" rx="0.9" ry="0.5" />
        <ellipse cx="45.6" cy="43.8" rx="1.1" ry="0.55" />
        <ellipse cx="40.6" cy="44.4" rx="0.8" ry="0.4" />
      </g>

      {/* lemon wedge */}
      <path d="M30.6 46.6a3.6 3.6 0 0 0 7.2 0z" fill="#FFE04D" />
      <path d="M31.4 46.6a2.8 2.6 0 0 0 5.6 0z" fill="#FFF3A6" />

      <path d="M10.4 34.4c2.6-4.4 8.6-7.6 16-8.6" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

/* ─────────────────────────────  TAKEAWAY — sealed bag + coffee  ───────────────────────────── */
export const TakeawayIcon = ({ size = 48, className = '' }) => {
  const id = useSvgIds('shadow', 'bag', 'side', 'cup', 'lid', 'seal');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id.bag} x1="8" y1="16" x2="36" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F1CC97" />
          <stop offset="1" stopColor="#CF9A5C" />
        </linearGradient>
        <linearGradient id={id.side} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C38A4E" />
          <stop offset="1" stopColor="#A9733C" />
        </linearGradient>
        <linearGradient id={id.cup} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D9D9D9" />
        </linearGradient>
        <linearGradient id={id.lid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4A4A" />
          <stop offset="1" stopColor="#1F1F1F" />
        </linearGradient>
        <linearGradient id={id.seal} x1="18" y1="18" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF5A64" />
          <stop offset="1" stopColor="#C81E2E" />
        </linearGradient>
      </defs>

      <GroundShadow id={id.shadow} cy={57} rx={23} />

      {/* bag */}
      <path d="M33.6 19.6 38 22v30.4l-4.4 3z" fill={`url(#${id.side})`} />
      <path d="M8.6 19.6h25v35.8H10.6a2 2 0 0 1-2-2z" fill={`url(#${id.bag})`} />
      <path d="M8.6 19.6h25v6.6h-25z" fill="#D9A86A" />
      <path d="M8.6 26.2h25" stroke="#B98143" strokeWidth="0.9" />
      <path d="M8.6 19.6 10 16.4l1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2 1.4-3.2 1.4 3.2z" fill="#E7BE85" />
      <circle cx="21.1" cy="26.4" r="4.4" fill="#FFFFFF" />
      <circle cx="21.1" cy="26.4" r="3.5" fill={`url(#${id.seal})`} />
      <path d="M19.7 26.6l1 1 2-2.2" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.6 31v19" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />

      {/* cup */}
      <path d="M38.4 31.4h17.2l-2.2 22.2a2.2 2.2 0 0 1-2.2 2H42.8a2.2 2.2 0 0 1-2.2-2z" fill={`url(#${id.cup})`} />
      <path d="M39.4 39.6h15.2l-.8 8.4H40.2z" fill="#E23744" />
      <path d="M40.6 41.6h12.8" stroke="#FF8A92" strokeWidth="0.8" strokeLinecap="round" opacity="0.8" />
      <rect x="36.8" y="27.6" width="20.4" height="4.6" rx="2.3" fill={`url(#${id.lid})`} />
      <path d="M39.2 27.6c.4-2 2.2-3.2 4.2-3.2h7.2c2 0 3.8 1.2 4.2 3.2z" fill="#3A3A3A" />
      <path d="M41.2 33.6l1.4 18.6" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M48 20.8c-1.4-1.6 1.4-3 0-4.6s1.4-3 0-4.6" stroke="#C4C4C4" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

/* ─────────────────────────────  EATLAYS SYMBOL — the steaming bowl  ───────────────────────────── */
export const EatLaysSymbol = ({ size = 32, color = '#E23744', className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M12 3.2c-1.5 1.5-1.5 3 0 4.5s1.5 3 0 4.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
    <path d="M18.6 3.2c-1.5 1.5-1.5 3 0 4.5s1.5 3 0 4.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
    <path
      d="M3.2 15.2h25.6c.6 0 1 .5.9 1.1-1 6.4-6.6 11.3-13.3 11.3h-.8c-6.7 0-12.3-4.9-13.3-11.3-.1-.6.3-1.1.9-1.1z"
      fill={color}
    />
    <path d="M9.6 20.4c1.6 2.2 3.8 3.4 6.4 3.4s4.8-1.2 6.4-3.4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
