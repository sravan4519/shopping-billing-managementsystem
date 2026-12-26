import React from 'react';
import {
  Beef,
  BookOpen,
  Camera,
  Car,
  Carrot,
  Coffee,
  Croissant,
  CupSoda,
  Flower2,
  Footprints,
  Gem,
  Gift,
  Hammer,
  Laptop,
  Milk,
  Package,
  Paintbrush,
  PawPrint,
  Pill,
  Printer,
  Scissors,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Sprout,
  Stethoscope,
  Store,
  UtensilsCrossed,
  Warehouse,
  WashingMachine,
  Wrench,
  Zap,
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
    case 'beverages':
      return <CupSoda className={className} />;
    case 'bakery':
      return <Croissant className={className} />;
    case 'dairy':
      return <Milk className={className} />;
    case 'salon':
      return <Scissors className={className} />;
    case 'beauty_parlour':
      return <Sparkles className={className} />;
    case 'medical':
      return <Pill className={className} />;
    case 'clinic':
      return <Stethoscope className={className} />;
    case 'clothing':
      return <Shirt className={className} />;
    case 'tailoring':
      return <Scissors className={className} />;
    case 'electronics':
      return <Laptop className={className} />;
    case 'mobile_repair':
      return <Smartphone className={className} />;
    case 'hardware':
      return <Hammer className={className} />;
    case 'electrical':
      return <Zap className={className} />;
    case 'paints':
      return <Paintbrush className={className} />;
    case 'stationery':
      return <BookOpen className={className} />;
    case 'print_shop':
      return <Printer className={className} />;
    case 'footwear':
      return <Footprints className={className} />;
    case 'fancy':
      return <Sparkles className={className} />;
    case 'jewellery':
      return <Gem className={className} />;
    case 'vegetables':
      return <Carrot className={className} />;
    case 'meat_fish':
      return <Beef className={className} />;
    case 'tea_stall':
      return <Coffee className={className} />;
    case 'restaurant':
      return <UtensilsCrossed className={className} />;
    case 'auto_parts':
      return <Car className={className} />;
    case 'mechanic':
      return <Wrench className={className} />;
    case 'furniture':
      return <Sofa className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'agro':
      return <Sprout className={className} />;
    case 'pet_shop':
      return <PawPrint className={className} />;
    case 'flower_shop':
      return <Flower2 className={className} />;
    case 'gift_toy':
      return <Gift className={className} />;
    case 'laundry':
      return <WashingMachine className={className} />;
    case 'photo_studio':
      return <Camera className={className} />;
    case 'general':
      return <Warehouse className={className} />;
    default:
      return <Package className={className} />;
  }
};
