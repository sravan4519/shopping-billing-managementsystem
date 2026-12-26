import React, { useEffect, useState } from 'react';
import { sanitizeImageUrl } from '../lib/imageUtils';

interface ProductThumbProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fit?: 'contain' | 'cover';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', { box: string; text: string }> = {
  sm: { box: 'w-9 h-9', text: 'text-xs' },
  md: { box: 'w-10 h-10', text: 'text-sm' },
  lg: { box: 'w-12 h-12', text: 'text-base' },
  xl: { box: 'w-14 h-14', text: 'text-lg' },
};

export const ProductThumb: React.FC<ProductThumbProps> = ({
  name,
  src,
  size = 'md',
  fit = 'contain',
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
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${dims.box} rounded-lg ${
          fit === 'contain' ? 'object-contain p-0.5 bg-white' : 'object-cover bg-[#F4F6F8]'
        } border border-[#D1D5DB] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dims.box} rounded-lg border border-[#D1D5DB] bg-[#F4F6F8] text-[#4B5563] font-semibold ${dims.text} flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {initial}
    </div>
  );
};
