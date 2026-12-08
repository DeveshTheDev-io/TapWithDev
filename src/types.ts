export type CardFinish = 'obsidian-metal' | 'brushed-titanium' | 'arctic-white' | 'walnut-grain';

export type SocialPlatformId =
  | 'instagram'
  | 'whatsapp'
  | 'youtube'
  | 'website'
  | 'twitter'
  | 'facebook'
  | 'linkedin'
  | 'menu'
  | 'upi'
  | 'custom';

export interface ExtraLink {
  id: string;
  platform: SocialPlatformId;
  label: string;
  url: string;
  enabled: boolean;
}

export interface NfcCardConfig {
  id: string;
  slug: string;
  businessName: string;
  category: string;
  tagline: string;
  googleReviewUrl: string;
  finish: CardFinish;
  accentColor: string;
  extraLinks: ExtraLink[];
  premiumUpgrade: boolean;
  aiReviewAssistantEnabled: boolean;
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

export interface CardOrder {
  id: string;
  cardId: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  shippingCity: string;
  finish: CardFinish;
  quantity: number;
  extraLinks: ExtraLink[];
  premiumUpgrade: boolean;
  designNotes: string;
  pricing: OrderPricingBreakdown;
  status: 'Confirmed' | 'In Design' | 'NFC Encoding' | 'Dispatched';
  createdAt: string;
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

export function calculateOrderPricing(
  enabledExtraLinksCount: number,
  quantity: number,
  premiumUpgrade: boolean
): OrderPricingBreakdown {
  const safeLinks = Math.max(0, Math.floor(enabledExtraLinksCount));
  const safeQty = Math.max(1, Math.min(100, Math.floor(quantity)));
  const baseReviewCardInr = PRICING_CONSTANTS.BASE_REVIEW_CARD_INR;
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
