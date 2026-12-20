import React from 'react';
import {
  BookOpen,
  Carrot,
  Croissant,
  Laptop,
  Package,
  Pill,
  Shirt,
  ShoppingBasket,
  Store,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { ShopTypeId } from '../types/shop';

export const ShopIcon: React.FC<{ type: ShopTypeId; className?: string }> = ({
  type,
  className = 'w-5 h-5',
}) => {
  switch (type) {
    case 'grocery':
      return <ShoppingBasket className={className} />;
    case 'supermarket':
      return <Store className={className} />;
    case 'medical':
      return <Pill className={className} />;
    case 'clothing':
      return <Shirt className={className} />;
    case 'electronics':
      return <Laptop className={className} />;
    case 'vegetables':
      return <Carrot className={className} />;
    case 'bakery':
      return <Croissant className={className} />;
    case 'stationery':
      return <BookOpen className={className} />;
    case 'hardware':
      return <Wrench className={className} />;
    case 'general':
      return <Warehouse className={className} />;
    default:
      return <Package className={className} />;
  }
};
