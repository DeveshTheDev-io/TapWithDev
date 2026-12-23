import type { CardFinish, HardwareFormFactor, SocialPlatformId } from './types';

export const GENERATED_IMAGES = {
  heroStudio: '/src/assets/images/hero_nfc_card_studio_1796656621812.jpg',
  cardFinishes: '/src/assets/images/card_finish_obsidian_1796656628114.jpg',
  retailCounter: '/src/assets/images/retail_counter_tap_1796656623693.jpg',
} as const;

export interface HardwareProductSpec {
  id: HardwareFormFactor;
  name: string;
  shortLabel: string;
  badge: string;
  priceInr: number;
  description: string;
  highlights: string[];
}

export const HARDWARE_CATALOG: HardwareProductSpec[] = [
  {
    id: 'business-card',
    name: 'NFC Digital Business Card',
    shortLabel: 'Digital Business Card',
    badge: 'All-in-One Profile',
    priceInr: 2000,
    description:
      'Smart NFC visiting card for instant contact saving (vCard), social links, services catalog, and one-tap sharing on iOS & Android.',
    highlights: ['One-tap Save Contact (.vcf)', 'Call, WhatsApp & Email actions', 'Services & portfolio showcase'],
  },
  {
    id: 'review-card',
    name: 'Google Review NFC Card',
    shortLabel: 'Google Review Card',
    badge: 'Most Popular',
    priceInr: 2000,
    description:
      'Dedicated tap-to-review card engineered for checkout counters with AI-assisted review drafting and live sentiment analytics.',
    highlights: ['Direct Google Review launch', 'AI review assistant built-in', 'QR backup on reverse face'],
  },
  {
    id: 'nfc-standee',
    name: 'Digital Business NFC Standee',
    shortLabel: 'NFC Counter Standee',
    badge: 'Tabletop Display',
    priceInr: 2500,
    description:
      'All-in-one countertop NFC & QR standee for reception desks, cafes, clinics, and retail showrooms—every link in one tap.',
    highlights: ['High-visibility counter stand', 'Dual NFC tap + QR scan', 'Reviews, menu, UPI & socials'],
  },
  {
    id: 'restaurant-table-card',
    name: 'Restaurant & Hotel Table NFC Card',
    shortLabel: 'Table Order & Review',
    badge: 'Hospitality Suite',
    priceInr: 2200,
    description:
      'Waterproof on-table NFC card & tent standee with digital menu, table ordering, instant UPI payment, waiter call alerts, and Google reviews.',
    highlights: ['On-table menu & order placement', '1-tap Waiter Call + Bill Pay', 'Post-meal AI Google reviews'],
  },
  {
    id: 'combo-2-plus-1',
    name: '2+1 NFC Combo Pack',
    shortLabel: '2+1 Combo Pack',
    badge: 'Best Value Kit',
    priceInr: 4500,
    description:
      'Complete multi-counter starter bundle combining 2 smart NFC cards and 1 tabletop NFC standee synced to one live hub.',
    highlights: ['2 NFC Cards + 1 NFC Standee', 'Shared live profile & links', 'Custom shape & brand printing'],
  },
];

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
  category:
    | 'Contact & Social'
    | 'Commerce & Marketplaces'
    | 'Payments'
    | 'Docs & Location'
    | 'Tech & Creative'
    | 'Travel & Reviews';
}

export const EXTRA_LINK_CATALOG: PlatformOption[] = [
  // Core Contact & Social (matching screenshot order)
  {
    platform: 'call',
    defaultLabel: 'Call',
    placeholderUrl: 'tel:+919820044510',
    category: 'Contact & Social',
  },
  {
    platform: 'whatsapp',
    defaultLabel: 'WhatsApp',
    placeholderUrl: 'https://wa.me/919820044510',
    category: 'Contact & Social',
  },
  {
    platform: 'email',
    defaultLabel: 'Email',
    placeholderUrl: 'mailto:hello@yourbusiness.in',
    category: 'Contact & Social',
  },
  {
    platform: 'linkedin',
    defaultLabel: 'LinkedIn',
    placeholderUrl: 'https://linkedin.com/company/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'facebook',
    defaultLabel: 'Facebook',
    placeholderUrl: 'https://facebook.com/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'instagram',
    defaultLabel: 'Instagram',
    placeholderUrl: 'https://instagram.com/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'github',
    defaultLabel: 'GitHub',
    placeholderUrl: 'https://github.com/yourbusiness',
    category: 'Tech & Creative',
  },
  {
    platform: 'telegram',
    defaultLabel: 'Telegram',
    placeholderUrl: 'https://t.me/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'discord',
    defaultLabel: 'Discord',
    placeholderUrl: 'https://discord.gg/yourserver',
    category: 'Tech & Creative',
  },
  {
    platform: 'paypal',
    defaultLabel: 'PayPal',
    placeholderUrl: 'https://paypal.me/yourbusiness',
    category: 'Payments',
  },
  {
    platform: 'snapchat',
    defaultLabel: 'Snapchat',
    placeholderUrl: 'https://snapchat.com/add/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'skype',
    defaultLabel: 'Skype',
    placeholderUrl: 'https://join.skype.com/invite/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'reddit',
    defaultLabel: 'Reddit',
    placeholderUrl: 'https://reddit.com/r/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'gdrive',
    defaultLabel: 'G Drive',
    placeholderUrl: 'https://drive.google.com/drive/folders/yourfolder',
    category: 'Docs & Location',
  },
  {
    platform: 'dropbox',
    defaultLabel: 'Dropbox',
    placeholderUrl: 'https://dropbox.com/sh/yourfolder',
    category: 'Docs & Location',
  },
  {
    platform: 'pinterest',
    defaultLabel: 'Pinterest',
    placeholderUrl: 'https://pinterest.com/yourbusiness',
    category: 'Tech & Creative',
  },
  {
    platform: 'behance',
    defaultLabel: 'Behance',
    placeholderUrl: 'https://behance.net/yourbusiness',
    category: 'Tech & Creative',
  },
  {
    platform: 'flipkart',
    defaultLabel: 'Flipkart',
    placeholderUrl: 'https://flipkart.com/seller/yourstore',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'indiamart',
    defaultLabel: 'IndiaMart',
    placeholderUrl: 'https://indiamart.com/yourbusiness',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'justdial',
    defaultLabel: 'Justdial',
    placeholderUrl: 'https://justdial.com/yourbusiness',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'amazon',
    defaultLabel: 'Amazon',
    placeholderUrl: 'https://amazon.in/shops/yourstore',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'meesho',
    defaultLabel: 'Meesho',
    placeholderUrl: 'https://meesho.com/yourstore',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'pdf',
    defaultLabel: 'PDF',
    placeholderUrl: 'https://yourbusiness.in/brochure.pdf',
    category: 'Docs & Location',
  },
  {
    platform: 'maps',
    defaultLabel: 'Find Us',
    placeholderUrl: 'https://maps.google.com/?q=Your+Business',
    category: 'Docs & Location',
  },
  {
    platform: 'youtube',
    defaultLabel: 'YouTube',
    placeholderUrl: 'https://youtube.com/@yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'website',
    defaultLabel: 'Website',
    placeholderUrl: 'https://yourbusiness.in',
    category: 'Docs & Location',
  },
  // Additional Digital Hub Platforms
  {
    platform: 'review',
    defaultLabel: 'Review Us',
    placeholderUrl: 'https://g.page/r/yourbusiness/review',
    category: 'Travel & Reviews',
  },
  {
    platform: 'twitter',
    defaultLabel: 'X (Twitter)',
    placeholderUrl: 'https://x.com/yourbusiness',
    category: 'Contact & Social',
  },
  {
    platform: 'spotify',
    defaultLabel: 'Spotify',
    placeholderUrl: 'https://open.spotify.com/show/yourshow',
    category: 'Tech & Creative',
  },
  {
    platform: 'paytm',
    defaultLabel: 'Paytm',
    placeholderUrl: 'https://paytm.me/yourbusiness',
    category: 'Payments',
  },
  {
    platform: 'phonepe',
    defaultLabel: 'PhonePe',
    placeholderUrl: 'https://phon.pe/yourbusiness',
    category: 'Payments',
  },
  {
    platform: 'gpay',
    defaultLabel: 'G Pay',
    placeholderUrl: 'https://gpay.app.goo.gl/yourbusiness',
    category: 'Payments',
  },
  {
    platform: 'upi',
    defaultLabel: 'UPI Pay',
    placeholderUrl: 'https://yourbusiness.in/pay',
    category: 'Payments',
  },
  {
    platform: 'menu',
    defaultLabel: 'Digital Menu',
    placeholderUrl: 'https://yourbusiness.in/menu',
    category: 'Commerce & Marketplaces',
  },
  {
    platform: 'fiverr',
    defaultLabel: 'Fiverr',
    placeholderUrl: 'https://fiverr.com/yourprofile',
    category: 'Tech & Creative',
  },
  {
    platform: 'linktree',
    defaultLabel: 'Linktree',
    placeholderUrl: 'https://linktr.ee/yourbusiness',
    category: 'Tech & Creative',
  },
  {
    platform: 'makemytrip',
    defaultLabel: 'MakeMyTrip',
    placeholderUrl: 'https://makemytrip.com/hotels/yourhotel',
    category: 'Travel & Reviews',
  },
  {
    platform: 'goibibo',
    defaultLabel: 'Goibibo',
    placeholderUrl: 'https://goibibo.com/hotels/yourhotel',
    category: 'Travel & Reviews',
  },
  {
    platform: 'agoda',
    defaultLabel: 'Agoda',
    placeholderUrl: 'https://agoda.com/yourhotel',
    category: 'Travel & Reviews',
  },
  {
    platform: 'booking',
    defaultLabel: 'Booking.com',
    placeholderUrl: 'https://booking.com/hotel/yourhotel',
    category: 'Travel & Reviews',
  },
  {
    platform: 'tripadvisor',
    defaultLabel: 'TripAdvisor',
    placeholderUrl: 'https://tripadvisor.com/yourlisting',
    category: 'Travel & Reviews',
  },
  {
    platform: 'oyo',
    defaultLabel: 'OYO',
    placeholderUrl: 'https://oyorooms.com/yourhotel',
    category: 'Travel & Reviews',
  },
  {
    platform: 'custom',
    defaultLabel: 'Custom Link',
    placeholderUrl: 'https://yourlink.com',
    category: 'Docs & Location',
  },
];

export const BUSINESS_CATEGORIES = [
  'NFC Products, IT & Branding',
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
