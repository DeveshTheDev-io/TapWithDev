import type { CardFinish, SocialPlatformId } from './types';

export const GENERATED_IMAGES = {
  heroStudio: '/src/assets/images/hero_nfc_card_studio_1796656621812.jpg',
  cardFinishes: '/src/assets/images/card_finish_obsidian_1796656628114.jpg',
  retailCounter: '/src/assets/images/retail_counter_tap_1796656623693.jpg',
  cosmicStudio: '/src/assets/images/cosmic_dev_studio_1796656625280.jpg',
} as const;

export interface FinishPreset {
  id: CardFinish;
  name: string;
  material: string;
  surfaceClass: string;
  textClass: string;
  mutedClass: string;
  borderClass: string;
  swatchHex: string;
}

export const FINISH_PRESETS: FinishPreset[] = [
  {
    id: 'obsidian-metal',
    name: 'Matte Obsidian Metal',
    material: 'Laser-etched anodized aluminum core',
    surfaceClass: 'bg-gradient-to-br from-[#18181B] via-[#09090B] to-[#27272A]',
    textClass: 'text-white',
    mutedClass: 'text-zinc-400',
    borderClass: 'border-zinc-700/80',
    swatchHex: '#18181B',
  },
  {
    id: 'brushed-titanium',
    name: 'Brushed Titanium',
    material: 'Satin silver alloy with micro-grain finish',
    surfaceClass: 'bg-gradient-to-br from-[#E4E4E7] via-[#D4D4D8] to-[#A1A1AA]',
    textClass: 'text-zinc-950',
    mutedClass: 'text-zinc-700',
    borderClass: 'border-zinc-400/70',
    swatchHex: '#D4D4D8',
  },
  {
    id: 'arctic-white',
    name: 'Arctic Matte PVC',
    material: 'Architectural matte polymer with UV ink',
    surfaceClass: 'bg-gradient-to-br from-[#FFFFFF] via-[#F4F4F5] to-[#E4E4E7]',
    textClass: 'text-zinc-950',
    mutedClass: 'text-zinc-500',
    borderClass: 'border-zinc-300',
    swatchHex: '#FAFAFA',
  },
  {
    id: 'walnut-grain',
    name: 'Smoked Walnut',
    material: 'FSC natural hardwood veneer over NTAG424',
    surfaceClass: 'bg-gradient-to-br from-[#452C1E] via-[#342015] to-[#24150D]',
    textClass: 'text-amber-50',
    mutedClass: 'text-amber-200/75',
    borderClass: 'border-amber-900/60',
    swatchHex: '#3B2316',
  },
];

export interface PlatformOption {
  platform: SocialPlatformId;
  defaultLabel: string;
  placeholderUrl: string;
  category: string;
}

export const EXTRA_LINK_CATALOG: PlatformOption[] = [
  {
    platform: 'instagram',
    defaultLabel: 'Instagram',
    placeholderUrl: 'https://instagram.com/yourbusiness',
    category: 'Social',
  },
  {
    platform: 'whatsapp',
    defaultLabel: 'WhatsApp Business',
    placeholderUrl: 'https://wa.me/919800000000',
    category: 'Messaging',
  },
  {
    platform: 'youtube',
    defaultLabel: 'YouTube Channel',
    placeholderUrl: 'https://youtube.com/@yourbusiness',
    category: 'Video',
  },
  {
    platform: 'website',
    defaultLabel: 'Official Website',
    placeholderUrl: 'https://yourbusiness.in',
    category: 'Web',
  },
  {
    platform: 'twitter',
    defaultLabel: 'X (Twitter)',
    placeholderUrl: 'https://x.com/yourbusiness',
    category: 'Social',
  },
  {
    platform: 'facebook',
    defaultLabel: 'Facebook Page',
    placeholderUrl: 'https://facebook.com/yourbusiness',
    category: 'Social',
  },
  {
    platform: 'linkedin',
    defaultLabel: 'LinkedIn',
    placeholderUrl: 'https://linkedin.com/company/yourbusiness',
    category: 'Professional',
  },
  {
    platform: 'menu',
    defaultLabel: 'Digital Menu / Catalog',
    placeholderUrl: 'https://yourbusiness.in/menu',
    category: 'Commerce',
  },
  {
    platform: 'upi',
    defaultLabel: 'UPI / Direct Pay',
    placeholderUrl: 'https://yourbusiness.in/pay',
    category: 'Payments',
  },
  {
    platform: 'custom',
    defaultLabel: 'Custom Destination',
    placeholderUrl: 'https://yourlink.com',
    category: 'Custom',
  },
];

export const BUSINESS_CATEGORIES = [
  'Specialty Cafe & Bakery',
  'Restaurant & Fine Dining',
  'Boutique Salon & Wellness',
  'Dental & Medical Clinic',
  'Retail & Apparel Store',
  'Fitness Studio & Gym',
  'Hotel & Hospitality',
  'Automotive & Detailing',
  'Agency & Consulting',
];

export const ACCENT_SWATCHES = [
  { name: 'Cobalt', hex: '#1D4ED8' },
  { name: 'Obsidian', hex: '#18181B' },
  { name: 'Emerald', hex: '#047857' },
  { name: 'Amber', hex: '#B45309' },
  { name: 'Crimson', hex: '#BE123C' },
];

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
