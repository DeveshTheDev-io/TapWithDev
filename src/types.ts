export type CardFinish = 'obsidian-metal' | 'brushed-titanium' | 'arctic-white' | 'walnut-grain';

export type HardwareFormFactor =
  | 'review-card'
  | 'business-card'
  | 'nfc-standee'
  | 'restaurant-table-card'
  | 'combo-2-plus-1';

export type SocialPlatformId =
  | 'call'
  | 'whatsapp'
  | 'email'
  | 'linkedin'
  | 'facebook'
  | 'instagram'
  | 'github'
  | 'telegram'
  | 'discord'
  | 'paypal'
  | 'snapchat'
  | 'skype'
  | 'reddit'
  | 'gdrive'
  | 'dropbox'
  | 'pinterest'
  | 'behance'
  | 'flipkart'
  | 'indiamart'
  | 'justdial'
  | 'amazon'
  | 'meesho'
  | 'pdf'
  | 'maps'
  | 'youtube'
  | 'website'
  | 'review'
  | 'twitter'
  | 'spotify'
  | 'makemytrip'
  | 'agoda'
  | 'tripadvisor'
  | 'goibibo'
  | 'oyo'
  | 'linktree'
  | 'fiverr'
  | 'booking'
  | 'paytm'
  | 'phonepe'
  | 'gpay'
  | 'menu'
  | 'upi'
  | 'catalog'
  | 'portfolio'
  | 'custom';

export interface CardServiceItem {
  id: string;
  title: string;
  description: string;
  priceLabel: string;
  category: string;
}

export interface ExtraLink {
  id: string;
  platform: SocialPlatformId;
  label: string;
  url: string;
  enabled: boolean;
}

export type CardActivationStatus = 'Pending' | 'Active' | 'Suspended';

export interface NfcCardConfig {
  id: string;
  slug: string;
  businessName: string;
  category: string;
  tagline: string;
  aboutBio?: string;
  contactPhone?: string;
  contactEmail?: string;
  location?: string;
  googleReviewUrl: string;
  hardwareType?: HardwareFormFactor;
  finish: CardFinish;
  accentColor: string;
  extraLinks: ExtraLink[];
  services?: CardServiceItem[];
  premiumUpgrade: boolean;
  aiReviewAssistantEnabled: boolean;
  activationStatus?: CardActivationStatus;
  activatedAt?: string;
  nfcUid?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  activationNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderPricingBreakdown {
  baseReviewCardInr: number;
  extraLinksCount: number;
  extraLinksTotalInr: number;
  unitCardPriceInr: number;
  quantity: number;
  cardsSubtotalInr: number;
  premiumUpgradeInr: number;
  totalInr: number;
}

export type OrderPaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type OrderStatus = 'Confirmed' | 'In Design' | 'NFC Encoding' | 'Dispatched' | 'Cancelled';

export interface CardOrder {
  id: string;
  cardId: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  shippingCity: string;
  hardwareType?: HardwareFormFactor;
  finish: CardFinish;
  quantity: number;
  extraLinks: ExtraLink[];
  premiumUpgrade: boolean;
  designNotes: string;
  pricing: OrderPricingBreakdown;
  paymentStatus?: OrderPaymentStatus;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface FinancialEntry {
  id: string;
  entryType: 'expense' | 'income';
  category: string;
  description: string;
  amountInr: number;
  orderId?: string;
  entryDate: string;
  createdAt: string;
}

export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueStatus = 'open' | 'investigating' | 'resolved';

export interface AdminIssue {
  id: string;
  orderId?: string;
  cardId?: string;
  title: string;
  description: string;
  category: string;
  severity: IssueSeverity;
  status: IssueStatus;
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export type SentimentLabel = 'positive' | 'neutral' | 'negative';
export type UrgencyLevel = 'low' | 'medium' | 'high';

export interface SentimentAnalysis {
  label: SentimentLabel;
  score: number; // -1.0 to 1.0
  confidence: number; // 0 to 100
  emotion: string;
  topics: string[];
  urgency: UrgencyLevel;
  summary: string;
}

export interface CustomerReview {
  id: string;
  cardId: string;
  businessName: string;
  customerName: string;
  rating: number; // 1-5
  reviewText: string;
  aiAssisted: boolean;
  highlights: string[];
  sentiment: SentimentAnalysis;
  ownerReply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface TapEvent {
  id: string;
  cardId: string;
  channel: 'review' | SocialPlatformId;
  timestamp: string;
}

export interface ExecutiveInsights {
  headline: string;
  summary: string;
  topStrengths: string[];
  watchAreas: string[];
  recommendedActions: string[];
  generatedAt: string;
}

export interface AppStatePayload {
  cards: NfcCardConfig[];
  orders: CardOrder[];
  reviews: CustomerReview[];
  tapEvents: TapEvent[];
}

export const PRICING_CONSTANTS = {
  BASE_REVIEW_CARD_INR: 2000,
  EXTRA_LINK_INR: 1000,
  PREMIUM_UPGRADE_INR: 2500,
} as const;

export const HARDWARE_BASE_PRICE_INR: Record<HardwareFormFactor, number> = {
  'review-card': 2000,
  'business-card': 2000,
  'nfc-standee': 2500,
  'restaurant-table-card': 2200,
  'combo-2-plus-1': 4500,
};

// ===== Hospitality (Restaurant & Hotel Table NFC System) =====

export type HospitalityVenueMode = 'restaurant' | 'hotel';

export interface HospitalityMenuItem {
  id: string;
  venue: HospitalityVenueMode;
  name: string;
  category: string;
  description: string;
  priceInr: number;
  isVeg: boolean;
  badge?: string;
  prepMinutes: number;
}

export interface TableOrderItem {
  itemId: string;
  name: string;
  priceInr: number;
  quantity: number;
}

export type HospitalityOrderStatus = 'Received' | 'Preparing' | 'Served' | 'Cancelled';
export type HospitalityPaymentMethod = 'UPI' | 'Card' | 'Room Charge' | 'Counter';

export interface HospitalityTableOrder {
  id: string;
  venue: HospitalityVenueMode;
  tableNumber: string;
  guestName: string;
  items: TableOrderItem[];
  notes: string;
  subtotalInr: number;
  taxInr: number;
  tipInr: number;
  totalInr: number;
  splitCount: number;
  status: HospitalityOrderStatus;
  paymentStatus: 'Unpaid' | 'Paid';
  paymentMethod?: HospitalityPaymentMethod;
  createdAt: string;
  updatedAt: string;
}

export type HospitalityRequestType =
  | 'Call Waiter'
  | 'Fresh Water'
  | 'Bring Bill'
  | 'Extra Cutlery'
  | 'Clean Table'
  | 'Wi-Fi Help'
  | 'Housekeeping'
  | 'Extra Towels'
  | 'Room Service'
  | 'Laundry Pickup'
  | 'Late Checkout'
  | 'Luggage Help';

export type HospitalityRequestStatus = 'Open' | 'Acknowledged' | 'Resolved';

export interface HospitalityServiceRequest {
  id: string;
  venue: HospitalityVenueMode;
  tableNumber: string;
  requestType: HospitalityRequestType;
  note: string;
  status: HospitalityRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalityStatePayload {
  orders: HospitalityTableOrder[];
  requests: HospitalityServiceRequest[];
}

export function calculateOrderPricing(
  enabledExtraLinksCount: number,
  quantity: number,
  premiumUpgrade: boolean,
  hardwareType: HardwareFormFactor = 'review-card'
): OrderPricingBreakdown {
  const safeLinks = Math.max(0, Math.floor(enabledExtraLinksCount));
  const safeQty = Math.max(1, Math.min(100, Math.floor(quantity)));
  const baseReviewCardInr =
    HARDWARE_BASE_PRICE_INR[hardwareType] ?? PRICING_CONSTANTS.BASE_REVIEW_CARD_INR;
  const extraLinksTotalInr = safeLinks * PRICING_CONSTANTS.EXTRA_LINK_INR;
  const unitCardPriceInr = baseReviewCardInr + extraLinksTotalInr;
  const cardsSubtotalInr = unitCardPriceInr * safeQty;
  const premiumUpgradeInr = premiumUpgrade ? PRICING_CONSTANTS.PREMIUM_UPGRADE_INR : 0;
  const totalInr = cardsSubtotalInr + premiumUpgradeInr;

  return {
    baseReviewCardInr,
    extraLinksCount: safeLinks,
    extraLinksTotalInr,
    unitCardPriceInr,
    quantity: safeQty,
    cardsSubtotalInr,
    premiumUpgradeInr,
    totalInr,
  };
}
