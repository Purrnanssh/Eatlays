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
    <div
      className={`p-4 rounded-2xl border transition-colors ${
        error
          ? 'border-[#E23744] bg-[#FFF1F2]'
          : checked
          ? 'border-[#E23744]/50 bg-[#FFF1F2]/45'
          : 'border-[#EBEBEB] bg-[#F7F7F7] hover:border-[#DDDDDD]'
      }`}
    >
      <label htmlFor={id} className="flex items-start gap-3.5 cursor-pointer select-none">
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
          <div
            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
              checked
                ? 'bg-[#E23744] border-[#E23744]'
                : 'bg-[#FFFFFF] border-[#DDDDDD] peer-hover:border-[#222222]'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {checked && <Check className="w-3.5 h-3.5 text-[#FFFFFF] stroke-[3]" />}
          </div>
        </div>

        <div className="flex-1 text-[13px]">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-[#222222]">
            <span>{title}</span>
            {required ? (
              <span className="text-[#E23744] text-[12px] font-medium">Required</span>
            ) : (
              <span className="text-[#6A6A6A] text-[11px] font-medium bg-[#FFFFFF] px-2 py-0.5 rounded-full border border-[#EBEBEB]">
                Optional
              </span>
            )}
          </div>

          {description && (
            <p className="text-[#6A6A6A] text-[12px] mt-1 leading-relaxed">
              {description}{' '}
              {policyLinkHref && policyLinkText && (
                <a
                  href={policyLinkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1 text-[#E23744] hover:text-[#B71C2B] font-semibold underline underline-offset-2 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {policyLinkText}
                </a>
              )}
            </p>
          )}

          {error && <p className="text-[#C81E2E] text-[12px] font-medium mt-1.5">{error}</p>}
        </div>
      </label>
    </div>
  );
};

export default ConsentCheckbox;
