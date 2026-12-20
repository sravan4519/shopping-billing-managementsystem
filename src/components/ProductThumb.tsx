import React, { useEffect, useState } from 'react';
import { sanitizeImageUrl } from '../lib/imageUtils';

interface ProductThumbProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; text: string }> = {
  sm: { box: 'w-9 h-9', text: 'text-xs' },
  md: { box: 'w-10 h-10', text: 'text-sm' },
  lg: { box: 'w-12 h-12', text: 'text-base' },
};

export const ProductThumb: React.FC<ProductThumbProps> = ({
  name,
  src,
  size = 'md',
  className = '',
}) => {
  const safeSrc = sanitizeImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  const initial = (name.trim().charAt(0) || 'P').toUpperCase();
  const dims = SIZE_CLASSES[size];

  if (safeSrc && !failed) {
    return (
      <img
        src={safeSrc}
        alt={name || 'Product'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims.box} rounded-lg object-cover border border-[#E5E7EB] bg-[#F4F6F8] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dims.box} rounded-lg border border-[#E5E7EB] bg-[#F4F6F8] text-[#4B5563] font-semibold ${dims.text} flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {initial}
    </div>
  );
};
