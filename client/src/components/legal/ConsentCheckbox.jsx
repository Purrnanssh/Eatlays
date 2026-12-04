import { Check } from 'lucide-react';

const ConsentCheckbox = ({
  id,
  name,
  checked,
  onChange,
  required = false,
  title,
  description,
  policyLinkText,
  policyLinkHref,
  error,
  disabled = false,
}) => {
  return (
    <div className={`p-4 rounded-2xl border transition-all ${
      error 
        ? 'border-[#FF5555]/50 bg-[#150F10]' 
        : checked 
          ? 'border-[#8FFF00]/50 bg-[#101710] shadow-[0_0_15px_rgba(143,255,0,0.08)]' 
          : 'border-[#263323] bg-[#090C09] hover:border-[#1B261B]'
    }`}>
      <label htmlFor={id} className="flex items-start gap-3.5 cursor-pointer select-none">
        {/* Custom Styled Checkbox Container */}
        <div className="relative flex items-center justify-center shrink-0 mt-0.5">
          <input
            type="checkbox"
            id={id}
            name={name}
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-required={required}
            disabled={disabled}
            className="peer sr-only"
          />
          <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
            checked 
              ? 'bg-[#8FFF00] border-[#8FFF00] shadow-[0_0_10px_rgba(143,255,0,0.4)]' 
              : 'bg-[#151F15] border-[#263323] peer-hover:border-[#8FFF00]/50'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
            {checked && <Check className="w-3.5 h-3.5 text-[#050705] stroke-[3.5]" />}
          </div>
        </div>

        {/* Text Content */}
        <div className="flex-1 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#F5F7F2] text-xs sm:text-sm">
            <span>{title}</span>
            {required ? (
              <span className="text-[#8FFF00] font-black text-xs">* (Required)</span>
            ) : (
              <span className="text-[#929B90] text-[10px] font-normal uppercase tracking-wider bg-[#101710] px-2 py-0.5 rounded-full border border-[#263323]">
                Optional
              </span>
            )}
          </div>

          {description && (
            <p className="text-[#B1B9AF] text-xs mt-1 leading-relaxed">
              {description}{' '}
              {policyLinkHref && policyLinkText && (
                <a
                  href={policyLinkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8FFF00] hover:text-[#A3FF12] underline underline-offset-2 font-semibold"
                  onClick={(e) => e.stopPropagation()}
                >
                  {policyLinkText}
                </a>
              )}
            </p>
          )}

          {error && (
            <p className="text-[#FF5555] text-[11px] font-bold mt-1.5 flex items-center gap-1">
              {error}
            </p>
          )}
        </div>
      </label>
    </div>
  );
};

export default ConsentCheckbox;

