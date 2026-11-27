import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Box,
  Cable,
  CheckCircle,
  CheckCircle2,
  Clock,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  Lock,
  MonitorSmartphone,
  Mouse,
  Sparkles,
  Tv,
  Wifi,
  Wrench,
} from 'lucide-react';
import type { AvailabilityStatus, InventoryCategory, ItemCondition } from '../../types';

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Laptop',
  'Desktop',
  'Monitor',
  'Keyboard',
  'Mouse',
  'Audio',
  'Networking',
  'Storage & Drives',
  'Accessories & Cables',
  'Other',
];

export const CATEGORY_CONFIG: Record<
  InventoryCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    bgColor: string;
    borderColor: string;
    skuPrefix: string;
    defaultBrands: string[];
  }
> = {
  Laptop: {
    label: 'Laptop',
    icon: Laptop,
    color: 'text-sky-700',
    bgColor: 'bg-sky-50',
    borderColor: 'border-sky-200',
    skuPrefix: 'LAP',
    defaultBrands: ['Apple', 'Dell', 'Lenovo', 'HP', 'Asus', 'Acer'],
  },
  Desktop: {
    label: 'Desktop',
    icon: MonitorSmartphone,
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    skuPrefix: 'DSK',
    defaultBrands: ['Apple', 'Dell', 'Lenovo', 'HP', 'Custom Build'],
  },
  Monitor: {
    label: 'Monitor',
    icon: Tv,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    skuPrefix: 'MON',
    defaultBrands: ['Dell', 'LG', 'Samsung', 'BenQ', 'ASUS'],
  },
  Keyboard: {
    label: 'Keyboard',
    icon: Keyboard,
    color: 'text-violet-700',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    skuPrefix: 'KEY',
    defaultBrands: ['Keychron', 'Logitech', 'Razer', 'Corsair', 'Apple'],
  },
  Mouse: {
    label: 'Mouse',
    icon: Mouse,
    color: 'text-teal-700',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    skuPrefix: 'MOU',
    defaultBrands: ['Logitech', 'Razer', 'Apple', 'SteelSeries', 'Zowie'],
  },
  Audio: {
    label: 'Audio',
    icon: Headphones,
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    skuPrefix: 'AUD',
    defaultBrands: ['Sony', 'Bose', 'Shure', 'Sennheiser', 'Audio-Technica'],
  },
  Networking: {
    label: 'Networking',
    icon: Wifi,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    skuPrefix: 'NET',
    defaultBrands: ['Cisco', 'Ubiquiti', 'TP-Link', 'Netgear', 'MikroTik'],
  },
  'Storage & Drives': {
    label: 'Storage & Drives',
    icon: HardDrive,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    skuPrefix: 'STR',
    defaultBrands: ['Samsung', 'SanDisk', 'Western Digital', 'Seagate', 'Crucial'],
  },
  'Accessories & Cables': {
    label: 'Accessories & Cables',
    icon: Cable,
    color: 'text-slate-700',
    bgColor: 'bg-slate-100',
    borderColor: 'border-slate-300',
    skuPrefix: 'ACC',
    defaultBrands: ['Anker', 'Belkin', 'CalDigit', 'Apple', 'UGREEN'],
  },
  Other: {
    label: 'Other',
    icon: Box,
    color: 'text-slate-600',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-200',
    skuPrefix: 'GEN',
    defaultBrands: ['Generic', 'OEM', 'Other'],
  },
};

export const CONDITION_CONFIG: Record<
  ItemCondition,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
    dotClass: string;
    description: string;
  }
> = {
  New: {
    label: 'New',
    icon: Sparkles,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50',
    dotClass: 'bg-emerald-500',
    description: 'Factory sealed or pristine condition.',
  },
  Good: {
    label: 'Good',
    icon: CheckCircle2,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-50',
    dotClass: 'bg-teal-500',
    description: 'Gently used with minimal cosmetic wear; fully operational.',
  },
  Used: {
    label: 'Used',
    icon: Clock,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50',
    dotClass: 'bg-amber-500',
    description: 'Noticeable signs of previous usage, fully functional.',
  },
  Damaged: {
    label: 'Damaged',
    icon: AlertTriangle,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50',
    dotClass: 'bg-rose-500',
    description: 'Physical flaws or hardware defects needing repair.',
  },
  'Under Maintenance': {
    label: 'Under Maintenance',
    icon: Wrench,
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50',
    dotClass: 'bg-orange-500',
    description: 'Currently undergoing servicing or hardware testing.',
  },
};

export const AVAILABILITY_CONFIG: Record<
  AvailabilityStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
    dotClass: string;
    description: string;
  }
> = {
  Available: {
    label: 'Available',
    icon: CheckCircle,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50',
    dotClass: 'bg-emerald-500',
    description: 'In stock and immediately deployable.',
  },
  Unavailable: {
    label: 'Unavailable',
    icon: Lock,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100',
    dotClass: 'bg-slate-500',
    description: 'Reserved, loaned, or currently assigned to staff.',
  },
  'Out of Stock': {
    label: 'Out of Stock',
    icon: AlertCircle,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50',
    dotClass: 'bg-rose-500',
    description: 'No units available in warehouse inventory.',
  },
};

export function generateSku(category: InventoryCategory, brand: string): string {
  const prefix = CATEGORY_CONFIG[category]?.skuPrefix ?? 'ITM';
  const brandCode = brand
    ? brand
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 3)
        .toUpperCase()
    : 'GEN';
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${brandCode}-${randomSuffix}`;
}

export const PRESET_ELECTRONICS_IMAGES: Array<{
  category: InventoryCategory;
  name: string;
  url: string;
}> = [
  {
    category: 'Laptop',
    name: 'MacBook Pro Space Black',
    url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Laptop',
    name: 'Modern Ultrabook',
    url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Desktop',
    name: 'Studio Workstation',
    url: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Monitor',
    name: 'Ultrawide 4K Display',
    url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Keyboard',
    name: 'Custom Mechanical Keyboard',
    url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Mouse',
    name: 'Ergonomic Precision Mouse',
    url: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Audio',
    name: 'Studio Wireless Headphones',
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Networking',
    name: 'High-Speed Enterprise Router',
    url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Storage & Drives',
    name: 'Portable NVMe SSD',
    url: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80',
  },
  {
    category: 'Accessories & Cables',
    name: 'Thunderbolt Dock & Hub',
    url: 'https://images.unsplash.com/photo-1622434641406-a158123450f9?auto=format&fit=crop&w=600&q=80',
  },
];
