import { AlertTriangle, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';

const InfoNotice = ({
  type = 'draft',
  title,
  children,
  className = '',
}) => {
  const configs = {
    draft: {
      border: 'border-[#EBEBEB]',
      bg: 'bg-[#F7F7F7]',
      icon: <AlertTriangle className="w-4 h-4 text-[#E23744] shrink-0" />,
      tag: 'Pre-launch draft',
      tagBg: 'bg-[#FFFFFF] text-[#6A6A6A] border-[#EBEBEB]',
    },
    prototype: {
      border: 'border-[#EBEBEB]',
      bg: 'bg-[#F7F7F7]',
      icon: <Info className="w-4 h-4 text-[#E23744] shrink-0" />,
      tag: 'Campus prototype',
      tagBg: 'bg-[#FFFFFF] text-[#6A6A6A] border-[#EBEBEB]',
    },
    warning: {
      border: 'border-[#FFE1E4]',
      bg: 'bg-[#FFF1F2]',
      icon: <ShieldAlert className="w-4 h-4 text-[#E23744] shrink-0" />,
      tag: 'Legal notice',
      tagBg: 'bg-[#FFFFFF] text-[#E23744] border-[#FFE1E4]',
    },
    success: {
      border: 'border-[#EBEBEB]',
      bg: 'bg-[#F7F7F7]',
      icon: <CheckCircle2 className="w-4 h-4 text-[#E23744] shrink-0" />,
      tag: 'Commitment',
      tagBg: 'bg-[#FFFFFF] text-[#222222] border-[#EBEBEB]',
    },
  };

  const current = configs[type] || configs.draft;

  return (
    <div className={`p-5 rounded-2xl border ${current.border} ${current.bg} ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2.5">
          {current.icon}
          {title && <h4 className="font-display font-semibold text-[15px] text-[#222222]">{title}</h4>}
        </div>
        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border self-start sm:self-auto ${current.tagBg}`}>
          {current.tag}
        </span>
      </div>
      <div className="text-[13px] sm:text-[14px] text-[#6A6A6A] leading-relaxed space-y-2">
        {children}
      </div>
    </div>
  );
};

export default InfoNotice;
