import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { SEARCH_SCOPES, SERVICES, searchPath } from './searchConfig';
import { lockScroll } from '../../utils/scrollLock';

/**
 * One quiet search field over a dimmed page. Searches dishes and kitchens or
 * Minute Man products, following the service the student is browsing.
 */
const SearchOverlay = ({ initialService = 'kitchens', onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [service, setService] = useState(initialService);
  const [query, setQuery] = useState('');
  const scope = SEARCH_SCOPES[service];

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    const unlock = lockScroll();
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const go = (value) => {
    navigate(searchPath(service, value));
    onClose();
  };

  const pickService = (key) => {
    setService(key);
    inputRef.current?.focus();
  };

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Search EatLays">
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 w-full h-full bg-[#222222]/25 backdrop-blur-[2px] animate-fade-in cursor-default"
      />

      <div className="relative bg-white h-full sm:h-auto sm:rounded-b-[32px] shadow-[0_12px_40px_rgba(0,0,0,0.12)] animate-rise-in">
        <div className="mx-auto max-w-[680px] px-5 sm:px-8 pt-5 pb-8 sm:pt-7 sm:pb-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-1.5" role="radiogroup" aria-label="Search in">
              {SERVICES.map((s) => {
                const active = s.key === service;
                return (
                  <button
                    key={s.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickService(s.key)}
                    className={`inline-flex items-center gap-1.5 h-9 pl-1 pr-3.5 rounded-full text-[13.5px] transition-colors focus-ring ${
                      active ? 'bg-[#222222] text-white font-semibold' : 'bg-[#F3F3F3] text-[#484848] font-medium hover:bg-[#EBEBEB]'
                    }`}
                  >
                    <span className={`flex rounded-full ${active ? 'bg-white' : ''}`}>
                      <s.Icon size={26} />
                    </span>
                    {s.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[#222222] hover:bg-[#F3F3F3] transition-colors focus-ring"
            >
              <X className="w-5 h-5" strokeWidth={2.2} />
            </button>
          </div>

          <form
            role="search"
            className="mt-5 relative"
            onSubmit={(e) => {
              e.preventDefault();
              go(query);
            }}
          >
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8C8C8C] pointer-events-none" strokeWidth={2.2} />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={scope.placeholder}
              aria-label={scope.placeholder}
              className="w-full h-14 pl-[52px] pr-5 rounded-2xl bg-[#F3F3F3] focus:bg-white border border-transparent focus:border-[#222222] text-[17px] text-[#222222] placeholder-[#8C8C8C] outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
            />
          </form>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Popular searches">
            {scope.suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => go(s)}
                  className="group inline-flex items-center gap-1 h-9 px-3.5 rounded-full border border-[#EBEBEB] text-[14px] text-[#484848] hover:border-[#222222] hover:text-[#222222] transition-colors focus-ring"
                >
                  {s}
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#B0B0B0] group-hover:text-[#222222] transition-colors" strokeWidth={2.2} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SearchOverlay;
