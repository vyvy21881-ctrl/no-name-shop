import { useState } from 'react';
import { Layers } from 'lucide-react';

interface ProductMediaProps {
  imageUrl: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
}

export function ProductMedia({ imageUrl, alt, title, subtitle, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div
        className={`w-full h-full bg-[#ECECE8] y2k-grid-bg flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div className="w-12 h-12 border border-[#111111]/20 rounded-xl bg-white/80 flex items-center justify-center mb-3">
          <Layers className="w-5 h-5 text-[#111111]" />
        </div>
        <p className="font-display text-sm font-bold text-[#111111] tracking-tight max-w-[18ch]">
          {title}
        </p>
        {subtitle && (
          <p className="font-khmer text-xs text-[#5C5C57] mt-1">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
