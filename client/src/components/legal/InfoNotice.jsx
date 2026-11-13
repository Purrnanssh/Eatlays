import { AlertTriangle, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';

const InfoNotice = ({ 
  type = 'draft', 
  title, 
  children, 
  className = '' 
}) => {
  const configs = {
    draft: {
      border: 'border-[#8FFF00]/40',
      bg: 'bg-[#101710]',
      icon: <AlertTriangle className="w-5 h-5 text-[#8FFF00] shrink-0" />,
      tag: 'DRAFT – PRE-LAUNCH REVIEW REQUIRED',
      tagBg: 'bg-[#151F15] text-[#8FFF00] border-[#8FFF00]/30',
      titleColor: 'text-[#F5F7F2]',
    },
    prototype: {
      border: 'border-[#263323]',
      bg: 'bg-[#090C09]',
      icon: <Info className="w-5 h-5 text-[#8FFF00] shrink-0" />,
      tag: 'CAMPUS PROTOTYPE NOTICE',
      tagBg: 'bg-[#151F15] text-[#8FFF00] border-[#1B261B]',
      titleColor: 'text-[#F5F7F2]',
    },
    warning: {
      border: 'border-[#FFB547]/40',
      bg: 'bg-[#15130A]',
      icon: <ShieldAlert className="w-5 h-5 text-[#FFB547] shrink-0" />,
      tag: 'LEGAL NOTICE',
      tagBg: 'bg-[#241A08] text-[#FFB547] border-[#FFB547]/30',
      titleColor: 'text-[#F5F7F2]',
    },
    success: {
      border: 'border-[#8FFF00]/40',
      bg: 'bg-[#101710]',
      icon: <CheckCircle2 className="w-5 h-5 text-[#8FFF00] shrink-0" />,
      tag: 'COMPLIANCE COMMITMENT',
      tagBg: 'bg-[#151F15] text-[#8FFF00] border-[#8FFF00]/30',
      titleColor: 'text-[#F5F7F2]',
    }
  };

  const current = configs[type] || configs.draft;

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border ${current.border} ${current.bg} shadow-lg relative overflow-hidden ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          {current.icon}
          {title && <h4 className={`font-display font-bold text-sm ${current.titleColor}`}>{title}</h4>}
        </div>
        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border self-start sm:self-auto ${current.tagBg}`}>
          {current.tag}
        </span>
      </div>
      <div className="text-xs sm:text-sm text-[#B1B9AF] leading-relaxed space-y-2 pl-0 sm:pl-7">
        {children}
      </div>
    </div>
  );
};

export default InfoNotice;

