import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  AdminIssue,
  AppStatePayload,
  CardActivationStatus,
  CardFinish,
  CardOrder,
  CardServiceItem,
  CustomerReview,
  ExtraLink,
  FinancialEntry,
  HardwareFormFactor,
  HospitalityOrderStatus,
  HospitalityPaymentMethod,
  HospitalityRequestStatus,
  HospitalityRequestType,
  HospitalityServiceRequest,
  HospitalityStatePayload,
  HospitalityTableOrder,
  HospitalityVenueMode,
  IssueSeverity,
  IssueStatus,
  NfcCardConfig,
  OrderPaymentStatus,
  OrderStatus,
  SentimentAnalysis,
  SocialPlatformId,
  TableOrderItem,
  TapEvent,
} from '../src/types.ts';
import { calculateOrderPricing } from '../src/types.ts';
import { createSeedState } from '../src/seedData.ts';
import { createHospitalitySeedState } from '../src/lib/hospitalityData.ts';
import {
  cardToRow,
  createInitialAdminSeed,
  fetchSupabasePublicState,
  financialToRow,
  getSupabaseClient,
  issueToRow,
  orderToRow,
  reviewToRow,
  rowToCard,
  rowToFinancial,
  rowToIssue,
  rowToOrder,
  rowToReview,
  tapEventToRow,
} from './supabase.ts';

const MODEL_NAME = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const FALLBACK_LOW_BUDGET_MODEL = 'gemini-3.1-flash-lite';

function resolveStorePath(): string {
  // Vercel and serverless runtimes have a read-only project filesystem; use os.tmpdir() there.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'tapwithdev-store.json');
  }
  return path.resolve(process.cwd(), 'data', 'store.json');
}

const STORE_PATH = resolveStorePath();

function resolveHospitalityStorePath(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'tapwithdev-hospitality-store.json');
  }
  return path.resolve(process.cwd(), 'data', 'hospitality-store.json');
}

const HOSPITALITY_STORE_PATH = resolveHospitalityStorePath();

function loadHospitalityStore(): HospitalityStatePayload {
  try {
    const dir = path.dirname(HOSPITALITY_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(HOSPITALITY_STORE_PATH)) {
      const seed = createHospitalitySeedState();
      try {
        fs.writeFileSync(HOSPITALITY_STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
      } catch {
        // Ignore on read-only FS
      }
      return seed;
    }
    const raw = fs.readFileSync(HOSPITALITY_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as HospitalityStatePayload;
    if (!Array.isArray(parsed.orders) || !Array.isArray(parsed.requests)) {
      return createHospitalitySeedState();
    }
    return parsed;
  } catch {
    return createHospitalitySeedState();
  }
}

function saveHospitalityStore(state: HospitalityStatePayload): void {
  try {
    const dir = path.dirname(HOSPITALITY_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(HOSPITALITY_STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal on ephemeral/read-only serverless containers.
  }
}

let hospitalityStore: HospitalityStatePayload = loadHospitalityStore();

function loadStore(): AppStatePayload {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedState();
      try {
        fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
      } catch {
        // Ignore write error on strictly read-only filesystems; stay in-memory.
      }
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AppStatePayload;
    if (!Array.isArray(parsed.cards) || !Array.isArray(parsed.reviews)) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function saveStore(state: AppStatePayload): void {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal on ephemeral/read-only serverless containers.
  }
}

let store: AppStatePayload = loadStore();

// Local fallback stores for admin finance/issues only used when Supabase env vars are absent.
const initialSeedForAdmin = createInitialAdminSeed(store.orders, store.cards);
let localFinancialEntries: FinancialEntry[] = initialSeedForAdmin.financialEntries;
let localIssues: AdminIssue[] = initialSeedForAdmin.issues;

function getAdminSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'tapwithdev-admin-session-key';
}

function getExpectedAdminCredentials(): { username: string; password: string } {
  return {
    username: process.env.ADMIN_USERNAME || 'Admin',
    password: process.env.ADMIN_PASSWORD || 'Admin123',
  };
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signAdminToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 12 * 3600_000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getAdminSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): { valid: boolean; username?: string } {
  if (!token || !token.includes('.')) return { valid: false };
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return { valid: false };
  const expectedSig = crypto
    .createHmac('sha256', getAdminSecret())
    .update(payload)
    .digest('base64url');
  if (!constantTimeEquals(sig, expectedSig)) return { valid: false };
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      u?: string;
      exp?: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return { valid: false };
    return { valid: true, username: parsed.u };
  } catch {
    return { valid: false };
  }
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const auth = req.headers.authorization ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const verified = verifyAdminToken(token);
  if (!verified.valid) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
    return;
  }
  next();
}

function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function buildLocalReviewDraft(params: {
  businessName: string;
  rating: number;
  highlights: string[];
  notes: string;
  tone: string;
}): string {
  const { businessName, rating, highlights, notes, tone } = params;
  const pick =
    highlights.length > 0 ? highlights.slice(0, 3).join(', ').toLowerCase() : 'overall experience';
  const noteText = notes.trim() ? ` ${notes.trim().replace(/\.$/, '')}.` : '';
  if (rating === 1) {
    return `Disappointing visit to ${businessName}. We faced issues with ${pick}.${noteText} Hoping the team addresses this promptly.`;
  }
  if (rating === 2) {
    return `Visited ${businessName} recently, and the experience fell short—especially around ${pick}.${noteText} There is clear room to improve service consistency.`;
  }
  if (rating === 3) {
    return `Decent overall visit at ${businessName}, though ${pick} could be smoother.${noteText} A few refinements would easily make this a 5-star spot.`;
  }
  if (tone.toLowerCase().startsWith('short')) {
    return `Loved ${businessName}! Great ${pick}.${noteText} Super smooth NFC tap experience.`;
  }
  if (tone.toLowerCase().startsWith('detailed')) {
    return `Had a genuinely memorable experience at ${businessName}. What stood out most was the ${pick}.${noteText} Everything felt thoughtful and effortless, and I would gladly recommend them to friends and family.`;
  }
  return `Really enjoyed my visit to ${businessName}! The ${pick} made everything stand out.${noteText} Happy to come back and recommend them.`;
}

function analyzeReviewSentimentLocally(
  reviewText: string,
  rating: number
): SentimentAnalysis {
  const text = reviewText.toLowerCase();
  const negWords = ['slow', 'wait', 'rude', 'cold', 'late', 'bad', 'worst', 'dirty', 'lukewarm', 'expensive', 'wrong', 'missing', 'disappoint'];
  const posWords = ['great', 'love', 'fast', 'friendly', 'fresh', 'clean', 'smooth', 'best', 'amazing', 'delicious', 'helpful', 'awesome', 'excellent'];
  const negHits = negWords.filter((w) => text.includes(w)).length;
  const posHits = posWords.filter((w) => text.includes(w)).length;

  const baseScore = (rating - 3) / 2;
  const score = Math.max(-1, Math.min(1, Number((baseScore + (posHits - negHits) * 0.1).toFixed(2))));
  const label: SentimentAnalysis['label'] =
    rating <= 2 || score <= -0.25 ? 'negative' : rating === 3 || score < 0.25 ? 'neutral' : 'positive';
  const urgency: SentimentAnalysis['urgency'] =
    label === 'negative' ? 'high' : label === 'neutral' ? 'medium' : 'low';
  const emotion =
    rating === 5 ? 'Delighted' : rating === 4 ? 'Satisfied' : rating === 3 ? 'Mixed' : rating === 2 ? 'Concerned' : 'Frustrated';

  const topics: string[] = [];
  if (/wait|slow|fast|speed|quick/.test(text)) topics.push('Service Speed');
  if (/staff|waiter|server|friendly|rude|barista/.test(text)) topics.push('Staff Hospitality');
  if (/food|menu|dish|coffee|taste|fresh|cold|biryani|dal/.test(text)) topics.push('Food & Quality');
  if (/pay|bill|upi|price|split|checkout/.test(text)) topics.push('Checkout & Billing');
  if (/clean|ambience|table|room|music|seating/.test(text)) topics.push('Ambience & Comfort');
  if (topics.length === 0) topics.push('Customer Experience');

  return {
    label,
    score,
    confidence: 86,
    emotion,
    topics: topics.slice(0, 4),
    urgency,
    summary:
      label === 'positive'
        ? `Guest shared a ${rating}/5 positive experience highlighting ${topics[0].toLowerCase()}.`
        : label === 'neutral'
          ? `Mixed ${rating}/5 feedback pointing to an opportunity to improve ${topics[0].toLowerCase()}.`
          : `Urgent ${rating}/5 concern regarding ${topics[0].toLowerCase()}—recommended for quick follow-up.`,
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in your deployment Environment Variables (or AI Studio Settings > Secrets).'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithLowBudgetFallback(
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const ai = getGeminiClient();
  const candidates = Array.from(new Set([MODEL_NAME, FALLBACK_LOW_BUDGET_MODEL]));
  let lastErr: unknown;
  for (const model of candidates) {
    try {
      return await ai.models.generateContent({ ...params, model });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeUrl(value: unknown): string {
  const raw = sanitizeString(value, 300);
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

function sanitizeExtraLinks(input: unknown): ExtraLink[] {
  if (!Array.isArray(input)) return [];
  const allowedPlatforms = new Set<SocialPlatformId>([
    'call',
    'whatsapp',
    'email',
    'linkedin',
    'facebook',
    'instagram',
    'github',
    'telegram',
    'discord',
    'paypal',
    'snapchat',
    'skype',
    'reddit',
    'gdrive',
    'dropbox',
    'pinterest',
    'behance',
    'flipkart',
    'indiamart',
    'justdial',
    'amazon',
    'meesho',
    'pdf',
    'maps',
    'youtube',
    'website',
    'review',
    'twitter',
    'spotify',
    'makemytrip',
    'agoda',
    'tripadvisor',
    'goibibo',
    'oyo',
    'linktree',
    'fiverr',
    'booking',
    'paytm',
    'phonepe',
    'gpay',
    'menu',
    'upi',
    'catalog',
    'portfolio',
    'custom',
  ]);
  return input.slice(0, 45).map((item, idx) => {
    const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const platform = allowedPlatforms.has(rec.platform as SocialPlatformId)
      ? (rec.platform as SocialPlatformId)
      : 'custom';
    return {
      id: sanitizeString(rec.id, 64) || `lnk_${Date.now()}_${idx}`,
      platform,
      label: sanitizeString(rec.label, 48) || platform,
      url: sanitizeUrl(rec.url),
      enabled: Boolean(rec.enabled),
    };
  });
}

function sanitizeFinish(value: unknown): CardFinish {
  const allowed: CardFinish[] = ['obsidian-metal', 'brushed-titanium', 'arctic-white', 'walnut-grain'];
  return allowed.includes(value as CardFinish) ? (value as CardFinish) : 'obsidian-metal';
}

function sanitizeHardwareType(value: unknown): HardwareFormFactor {
  const allowed: HardwareFormFactor[] = [
    'review-card',
    'business-card',
    'nfc-standee',
    'restaurant-table-card',
    'combo-2-plus-1',
  ];
  return allowed.includes(value as HardwareFormFactor) ? (value as HardwareFormFactor) : 'review-card';
}

function sanitizeServices(input: unknown): CardServiceItem[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, 12)
    .map((item, idx) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const title = sanitizeString(rec.title, 80);
      if (!title) return null;
      return {
        id: sanitizeString(rec.id, 64) || `srv_${Date.now()}_${idx}`,
        title,
        description: sanitizeString(rec.description, 220),
        priceLabel: sanitizeString(rec.priceLabel, 32) || 'Custom Quote',
        category: sanitizeString(rec.category, 40) || 'Service',
      };
    })
    .filter((item): item is CardServiceItem => item !== null);
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'tapwithdev-card'
  );
}

async function analyzeReviewSentimentWithGemini(
  reviewText: string,
  rating: number,
  businessName: string
): Promise<SentimentAnalysis> {
  const response = await generateWithLowBudgetFallback({
    contents: `Analyze this customer review for "${businessName}" (Star Rating: ${rating}/5):\n\n"${reviewText}"`,
    config: {
      systemInstruction:
        'You are a precise customer experience sentiment analyst for small businesses. Return structured JSON classifying the sentiment, numerical polarity score from -1.0 to 1.0, confidence percentage 0-100, concise emotion word, 2-4 concise business topics (e.g. Service Speed, Staff Hospitality, Product Quality, Pricing, Ambience), operational urgency (low, medium, or high), and a single concise summary sentence.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description: 'Must be exactly one of: positive, neutral, negative',
          },
          score: {
            type: Type.NUMBER,
            description: 'Polarity score between -1.0 (very negative) and 1.0 (very positive)',
          },
          confidence: {
            type: Type.NUMBER,
            description: 'Confidence score from 0 to 100',
          },
          emotion: {
            type: Type.STRING,
            description: 'Primary customer emotion in one word, e.g., Delighted, Satisfied, Mixed, Frustrated',
          },
          topics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 concise operational themes mentioned in the review',
          },
          urgency: {
            type: Type.STRING,
            description: 'Must be exactly one of: low, medium, high',
          },
          summary: {
            type: Type.STRING,
            description: 'One-sentence operational summary for the business manager',
          },
        },
        required: ['label', 'score', 'confidence', 'emotion', 'topics', 'urgency', 'summary'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  const parsed = JSON.parse(rawText) as Partial<SentimentAnalysis>;
  const label =
    parsed.label === 'positive' || parsed.label === 'neutral' || parsed.label === 'negative'
      ? parsed.label
      : rating >= 4
        ? 'positive'
        : rating === 3
          ? 'neutral'
          : 'negative';

  const urgency =
    parsed.urgency === 'low' || parsed.urgency === 'medium' || parsed.urgency === 'high'
      ? parsed.urgency
      : label === 'negative'
        ? 'high'
        : label === 'neutral'
          ? 'medium'
          : 'low';

  return {
    label,
    score: typeof parsed.score === 'number' ? Math.max(-1, Math.min(1, Number(parsed.score.toFixed(2)))) : 0,
    confidence:
      typeof parsed.confidence === 'number' ? Math.max(1, Math.min(100, Math.round(parsed.confidence))) : 90,
    emotion: sanitizeString(parsed.emotion, 32) || 'Reflective',
    topics:
      Array.isArray(parsed.topics) && parsed.topics.length > 0
        ? parsed.topics.slice(0, 4).map((t) => sanitizeString(t, 32)).filter(Boolean)
        : ['Customer Experience'],
    urgency,
    summary: sanitizeString(parsed.summary, 240) || 'Customer feedback recorded via TapwithDev NFC card.',
  };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  if (
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('GEMINI_API_KEY')
  ) {
    return {
      status: 400,
      message:
        'Gemini API key is missing or invalid. Set GEMINI_API_KEY in Vercel Environment Variables (or AI Studio Settings > Secrets).',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please try again in a moment.',
    };
  }
  return { status: 500, message };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    const supabase = getSupabaseClient();
    res.json({
      status: 'ok',
      service: 'tapwithdev-api',
      supabaseConnected: Boolean(supabase),
    });
  });

  router.get('/state', async (_req, res) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const remoteState = await fetchSupabasePublicState(supabase);
        res.json(remoteState);
        return;
      } catch (err) {
        console.error('Supabase /state fallback:', err);
      }
    }
    res.json(store);
  });

  router.post('/cards', async (req, res) => {
    const body = req.body ?? {};
    const businessName = sanitizeString(body.businessName, 80);
    if (!businessName) {
      res.status(400).json({ error: 'Business name is required.' });
      return;
    }

    const now = new Date().toISOString();
    const card: NfcCardConfig = {
      id: sanitizeString(body.id, 64) || `card_${Date.now()}`,
      slug: slugify(businessName),
      businessName,
      category: sanitizeString(body.category, 60) || 'Local Business',
      tagline: sanitizeString(body.tagline, 160) || 'Tap to share your experience or connect with us.',
      aboutBio: sanitizeString(body.aboutBio, 500) || undefined,
      contactPhone: sanitizeString(body.cardPhone ?? body.contactPhone, 32) || undefined,
      contactEmail: sanitizeString(body.cardEmail ?? body.contactEmail, 120) || undefined,
      location: sanitizeString(body.location, 120) || undefined,
      googleReviewUrl: sanitizeUrl(body.googleReviewUrl) || 'https://g.page/r/tapwithdev/review',
      hardwareType: sanitizeHardwareType(body.hardwareType),
      finish: sanitizeFinish(body.finish),
      accentColor: sanitizeString(body.accentColor, 24) || '#1D4ED8',
      extraLinks: sanitizeExtraLinks(body.extraLinks),
      services: sanitizeServices(body.services),
      premiumUpgrade: Boolean(body.premiumUpgrade),
      aiReviewAssistantEnabled: body.aiReviewAssistantEnabled !== false,
      createdAt: now,
      updatedAt: now,
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data: existing } = await supabase
          .from('cards')
          .select('created_at')
          .eq('id', card.id)
          .maybeSingle();
        if (existing?.created_at) {
          card.createdAt = String(existing.created_at);
        }
        const { data, error } = await supabase
          .from('cards')
          .upsert(cardToRow(card), { onConflict: 'id' })
          .select('*')
          .single();
        if (error) throw error;
        res.status(201).json({ card: rowToCard(data) });
        return;
      } catch (err) {
        console.error('Supabase /cards error:', err);
        res.status(500).json({ error: 'Unable to save card profile to Supabase.' });
        return;
      }
    }

    const existingIdx = store.cards.findIndex((c) => c.id === card.id);
    if (existingIdx >= 0) {
      card.createdAt = store.cards[existingIdx].createdAt;
      store.cards[existingIdx] = card;
    } else {
      store.cards.unshift(card);
    }

    saveStore(store);
    res.status(201).json({ card });
  });

  router.post('/orders', async (req, res) => {
    const body = req.body ?? {};
    const businessName = sanitizeString(body.businessName, 80);
    const contactName = sanitizeString(body.contactName, 80);
    const contactEmail = sanitizeString(body.contactEmail, 120);
    const contactPhone = sanitizeString(body.contactPhone, 32);
    const shippingCity = sanitizeString(body.shippingCity, 60);

    if (!businessName || !contactName || !contactEmail || !contactPhone) {
      res.status(400).json({
        error: 'Business name, contact name, email, and phone number are required to place an order.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const extraLinks = sanitizeExtraLinks(body.extraLinks);
    const enabledLinks = extraLinks.filter((l) => l.enabled);
    const quantity = Math.max(1, Math.min(100, Number(body.quantity) || 1));
    const premiumUpgrade = Boolean(body.premiumUpgrade);
    const finish = sanitizeFinish(body.finish);
    const hardwareType = sanitizeHardwareType(body.hardwareType);
    const services = sanitizeServices(body.services);

    const pricing = calculateOrderPricing(enabledLinks.length, quantity, premiumUpgrade, hardwareType);
    const now = new Date().toISOString();

    const cardId = sanitizeString(body.cardId, 64) || `card_${Date.now()}`;
    const card: NfcCardConfig = {
      id: cardId,
      slug: slugify(businessName),
      businessName,
      category: sanitizeString(body.category, 60) || 'Local Business',
      tagline: sanitizeString(body.tagline, 160) || 'Tap to leave a review and follow our channels.',
      aboutBio: sanitizeString(body.aboutBio, 500) || undefined,
      contactPhone: sanitizeString(body.cardPhone ?? body.contactPhone, 32) || undefined,
      contactEmail: sanitizeString(body.cardEmail ?? body.contactEmail, 120) || undefined,
      location: sanitizeString(body.location, 120) || undefined,
      googleReviewUrl:
        sanitizeUrl(body.googleReviewUrl) || `https://g.page/r/${slugify(businessName)}/review`,
      hardwareType,
      finish,
      accentColor: sanitizeString(body.accentColor, 24) || '#1D4ED8',
      extraLinks,
      services,
      premiumUpgrade,
      aiReviewAssistantEnabled: body.aiReviewAssistantEnabled !== false,
      activationStatus: 'Pending',
      ownerName: contactName,
      ownerPhone: contactPhone,
      ownerEmail: contactEmail,
      createdAt: now,
      updatedAt: now,
    };

    const order: CardOrder = {
      id: `ord_twd_${Math.floor(1050 + Math.random() * 8900)}`,
      cardId: card.id,
      businessName,
      contactName,
      contactEmail,
      contactPhone,
      shippingCity: shippingCity || 'India',
      hardwareType,
      finish,
      quantity,
      extraLinks: enabledLinks,
      premiumUpgrade,
      designNotes: sanitizeString(body.designNotes, 400),
      pricing,
      paymentStatus: 'Pending',
      status: premiumUpgrade ? 'In Design' : 'Confirmed',
      createdAt: now,
      updatedAt: now,
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data: existingCard } = await supabase
          .from('cards')
          .select('created_at, activation_status, activated_at, nfc_uid, activation_notes')
          .eq('id', card.id)
          .maybeSingle();
        if (existingCard?.created_at) {
          card.createdAt = String(existingCard.created_at);
        }
        if (existingCard?.activation_status) {
          card.activationStatus = existingCard.activation_status as CardActivationStatus;
        }
        if (existingCard?.activated_at) {
          card.activatedAt = String(existingCard.activated_at);
        }
        if (existingCard?.nfc_uid) {
          card.nfcUid = String(existingCard.nfc_uid);
        }
        if (existingCard?.activation_notes) {
          card.activationNotes = String(existingCard.activation_notes);
        }

        const { data: savedCardRow, error: cardErr } = await supabase
          .from('cards')
          .upsert(cardToRow(card), { onConflict: 'id' })
          .select('*')
          .single();
        if (cardErr) throw cardErr;

        const { data: savedOrderRow, error: orderErr } = await supabase
          .from('orders')
          .insert(orderToRow(order))
          .select('*')
          .single();
        if (orderErr) throw orderErr;

        res.status(201).json({
          order: rowToOrder(savedOrderRow),
          card: rowToCard(savedCardRow),
        });
        return;
      } catch (err) {
        console.error('Supabase /orders error:', err);
        res.status(500).json({ error: 'Unable to store order in Supabase database.' });
        return;
      }
    }

    const existingIdx = store.cards.findIndex((c) => c.id === cardId);
    if (existingIdx >= 0) {
      card.createdAt = store.cards[existingIdx].createdAt;
      store.cards[existingIdx] = card;
    } else {
      store.cards.unshift(card);
    }

    store.orders.unshift(order);
    saveStore(store);
    res.status(201).json({ order, card });
  });

  router.post('/taps', async (req, res) => {
    const body = req.body ?? {};
    const cardId = sanitizeString(body.cardId, 64);
    const channel = sanitizeString(body.channel, 32) as TapEvent['channel'];
    if (!cardId || !channel) {
      res.status(400).json({ error: 'cardId and channel are required.' });
      return;
    }
    const event: TapEvent = {
      id: `tap_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      cardId,
      channel,
      timestamp: new Date().toISOString(),
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        await supabase.from('tap_events').insert(tapEventToRow(event));
      } catch (err) {
        console.error('Supabase /taps insert error:', err);
      }
      res.status(201).json({ event });
      return;
    }

    store.tapEvents.unshift(event);
    if (store.tapEvents.length > 500) {
      store.tapEvents = store.tapEvents.slice(0, 500);
    }
    saveStore(store);
    res.status(201).json({ event });
  });

  router.post('/ai/assist-review', async (req, res) => {
    try {
      const body = req.body ?? {};
      const businessName = sanitizeString(body.businessName, 80);
      const category = sanitizeString(body.category, 60) || 'local business';
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 5));
      const rawNotes = sanitizeString(body.notes, 400);
      const tone = sanitizeString(body.tone, 40) || 'Natural & Warm';
      const highlights: string[] = Array.isArray(body.highlights)
        ? body.highlights.slice(0, 6).map((h: unknown) => sanitizeString(h, 40)).filter(Boolean)
        : [];
      const servicesList: string[] = Array.isArray(body.services)
        ? body.services.slice(0, 4).map((s: unknown) => sanitizeString(s, 50)).filter(Boolean)
        : [];
      const tagline = sanitizeString(body.tagline, 120);

      if (!businessName) {
        res.status(400).json({ error: 'Business name is required.' });
        return;
      }

      const starGuidance: Record<number, string> = {
        1: '1/5 Stars (Very Dissatisfied): Express clear frustration or disappointment about poor service, delays, or quality issues. Do NOT compliment or recommend the business.',
        2: '2/5 Stars (Unsatisfied): Write a critical-but-fair review focusing on what fell short or disappointed you; at most briefly note one minor positive if mentioned, and state what needs fixing.',
        3: '3/5 Stars (Mixed / Average): Write a balanced, lukewarm review noting both something decent and a clear friction point explaining why it fell short of 4 or 5 stars.',
        4: '4/5 Stars (Satisfied): Write a genuinely positive review with appreciative feedback and either understated praise or one small constructive suggestion keeping it from 5 stars.',
        5: '5/5 Stars (Delighted): Write a warm, enthusiastic, appreciative review highlighting what stood out and clearly recommending the business.',
      };

      const prompt = [
        `Business: ${businessName} (${category})`,
        tagline ? `Focus: ${tagline}` : '',
        servicesList.length > 0 ? `Offerings: ${servicesList.join(', ')}` : '',
        `Star Rating: ${rating} out of 5`,
        `Star Calibration: ${starGuidance[rating] ?? starGuidance[5]}`,
        highlights.length > 0 ? `Customer Selected Highlights: ${highlights.join(', ')}` : '',
        rawNotes ? `Customer Rough Note: "${rawNotes}"` : '',
        `Desired Tone: ${tone}`,
        'Write a single genuine, grounded customer review (2 to 3 natural sentences, 35–60 words) that sounds like a real person wrote it on their phone right after visiting. Strictly match the emotional sentiment to the Star Rating above. Avoid clichés, buzzwords, or marketing fluff.',
      ]
        .filter(Boolean)
        .join('\n');

      if (!isGeminiConfigured()) {
        res.json({
          draft: buildLocalReviewDraft({ businessName, rating, highlights, notes: rawNotes, tone }),
          aiSource: 'local-preview',
        });
        return;
      }

      const response = await generateWithLowBudgetFallback({
        contents: prompt,
        config: {
          maxOutputTokens: 160,
          temperature: 0.7,
          systemInstruction:
            'You help real walk-in customers turn quick impressions into clear, authentic Google reviews calibrated strictly to their chosen star rating (1 to 5). Never write positive praise for 1-2 star ratings, and never sound dissatisfied for 4-5 star ratings. Output only the review text itself with no quotation marks, prefixes, or commentary.',
        },
      });

      const draft = (response.text ?? '').trim().replace(/^["']|["']$/g, '');
      if (!draft) {
        res.status(502).json({ error: 'AI returned an empty review draft. Please try again.' });
        return;
      }

      res.json({ draft });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  router.post('/ai/analyze-sentiment', async (req, res) => {
    try {
      const body = req.body ?? {};
      const reviewText = sanitizeString(body.reviewText, 1200);
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 4));
      const businessName = sanitizeString(body.businessName, 80) || 'Business';

      if (!reviewText) {
        res.status(400).json({ error: 'Review text is required for sentiment analysis.' });
        return;
      }

      if (!isGeminiConfigured()) {
        res.json({
          sentiment: analyzeReviewSentimentLocally(reviewText, rating),
          aiSource: 'local-preview',
        });
        return;
      }

      const sentiment = await analyzeReviewSentimentWithGemini(reviewText, rating, businessName);
      res.json({ sentiment, aiSource: 'gemini' });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  router.post('/reviews', async (req, res) => {
    try {
      const body = req.body ?? {};
      const cardId = sanitizeString(body.cardId, 64);
      const businessName = sanitizeString(body.businessName, 80);
      const customerName = sanitizeString(body.customerName, 60) || 'Verified Visitor';
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 5));
      const reviewText = sanitizeString(body.reviewText, 1200);
      const aiAssisted = Boolean(body.aiAssisted);
      const highlights: string[] = Array.isArray(body.highlights)
        ? body.highlights.slice(0, 6).map((h: unknown) => sanitizeString(h, 40)).filter(Boolean)
        : [];

      if (!cardId || !businessName || !reviewText) {
        res.status(400).json({ error: 'Card ID, business name, and review text are required.' });
        return;
      }

      const sentiment = isGeminiConfigured()
        ? await analyzeReviewSentimentWithGemini(reviewText, rating, businessName)
        : analyzeReviewSentimentLocally(reviewText, rating);

      const review: CustomerReview = {
        id: `rev_${Date.now()}`,
        cardId,
        businessName,
        customerName,
        rating,
        reviewText,
        aiAssisted,
        highlights,
        sentiment,
        createdAt: new Date().toISOString(),
      };

      const tapEvent: TapEvent = {
        id: `tap_rev_${Date.now()}`,
        cardId,
        channel: 'review',
        timestamp: review.createdAt,
      };

      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.from('reviews').insert(reviewToRow(review));
        await supabase.from('tap_events').insert(tapEventToRow(tapEvent));
        res.status(201).json({ review });
        return;
      }

      store.reviews.unshift(review);
      store.tapEvents.unshift(tapEvent);
      saveStore(store);

      res.status(201).json({ review });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  router.post('/ai/suggest-reply', async (req, res) => {
    try {
      const body = req.body ?? {};
      const businessName = sanitizeString(body.businessName, 80);
      const customerName = sanitizeString(body.customerName, 60) || 'there';
      const reviewText = sanitizeString(body.reviewText, 1200);
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 4));
      const sentimentLabel = sanitizeString(body.sentimentLabel, 24) || 'neutral';

      if (!businessName || !reviewText) {
        res.status(400).json({ error: 'Business name and review text are required.' });
        return;
      }

      if (!isGeminiConfigured()) {
        const reply =
          rating >= 4
            ? `Thank you so much for visiting ${businessName}, ${customerName}! We truly appreciate your feedback and look forward to welcoming you back soon.`
            : `Thank you for sharing honest feedback, ${customerName}. We apologize for falling short at ${businessName} and are reviewing this with our team right away.`;
        res.json({ reply, aiSource: 'local-preview' });
        return;
      }

      const response = await generateWithLowBudgetFallback({
        contents: `Business: ${businessName}\nCustomer: ${customerName}\nRating: ${rating}/5 (${sentimentLabel})\nReview: "${reviewText}"\n\nWrite a concise, genuine owner reply (2 sentences max) that acknowledges the specific detail mentioned. If negative or neutral, take ownership and offer a constructive next step without sounding robotic or defensive.`,
        config: {
          maxOutputTokens: 140,
          systemInstruction:
            'You are a thoughtful small-business owner replying directly to customer reviews. Output only the reply text with no quotes or preamble.',
        },
      });

      const reply = (response.text ?? '').trim().replace(/^["']|["']$/g, '');
      if (!reply) {
        res.status(502).json({ error: 'Could not generate a reply draft.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  router.post('/reviews/:id/reply', async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const ownerReply = sanitizeString(req.body?.ownerReply, 600);
    if (!ownerReply) {
      res.status(400).json({ error: 'Reply text cannot be empty.' });
      return;
    }

    const repliedAt = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('reviews')
        .update({ owner_reply: ownerReply, replied_at: repliedAt })
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (!error && data) {
        res.json({ review: rowToReview(data) });
        return;
      }
      res.json({ review: { id, ownerReply, repliedAt } });
      return;
    }

    const idx = store.reviews.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.json({
        review: {
          id,
          ownerReply,
          repliedAt,
        },
      });
      return;
    }

    store.reviews[idx] = {
      ...store.reviews[idx],
      ownerReply,
      repliedAt,
    };
    saveStore(store);
    res.json({ review: store.reviews[idx] });
  });

  router.post('/ai/insights', async (req, res) => {
    try {
      const cardId = sanitizeString(req.body?.cardId, 64);
      const clientReviews = Array.isArray(req.body?.reviews)
        ? (req.body.reviews as CustomerReview[])
        : null;
      const sourceReviews =
        clientReviews && clientReviews.length > 0 ? clientReviews : store.reviews;
      const relevantReviews = cardId
        ? sourceReviews.filter((r) => r.cardId === cardId)
        : sourceReviews;

      if (relevantReviews.length === 0) {
        res.status(400).json({ error: 'No reviews available yet to generate insights.' });
        return;
      }

      const businessName = relevantReviews[0].businessName;
      const digest = relevantReviews
        .slice(0, 25)
        .map(
          (r) =>
            `[${r.rating}★ | ${r.sentiment.label} (${r.sentiment.score}) | Topics: ${r.sentiment.topics.join(', ')}] "${r.reviewText}"`
        )
        .join('\n');

      const response = await generateWithLowBudgetFallback({
        contents: `Generate an executive customer-sentiment briefing for "${businessName}" based on these ${relevantReviews.length} recent NFC-captured reviews:\n\n${digest}`,
        config: {
          systemInstruction:
            'You are a customer experience strategist at TapwithDev advising a merchant. Be specific, concrete, and grounded strictly in the provided reviews.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'Concise 8-12 word executive headline summarizing current customer sentiment',
              },
              summary: {
                type: Type.STRING,
                description: '2-sentence plain-language synthesis of customer feedback trends',
              },
              topStrengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concrete strengths praised by customers',
              },
              watchAreas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 specific friction points or risks to monitor',
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 practical operational actions the business can take this week',
              },
            },
            required: ['headline', 'summary', 'topStrengths', 'watchAreas', 'recommendedActions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        insights: {
          headline: sanitizeString(parsed.headline, 140) || 'Customer Sentiment Summary',
          summary: sanitizeString(parsed.summary, 400) || '',
          topStrengths: Array.isArray(parsed.topStrengths) ? parsed.topStrengths.slice(0, 4) : [],
          watchAreas: Array.isArray(parsed.watchAreas) ? parsed.watchAreas.slice(0, 4) : [],
          recommendedActions: Array.isArray(parsed.recommendedActions)
            ? parsed.recommendedActions.slice(0, 4)
            : [],
          generatedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- Hidden Admin Panel Endpoints ---
  router.post('/admin/login', (req, res) => {
    const username = sanitizeString(req.body?.username, 64);
    const password = sanitizeString(req.body?.password, 128);
    const expected = getExpectedAdminCredentials();

    if (!constantTimeEquals(username, expected.username) || !constantTimeEquals(password, expected.password)) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const token = signAdminToken(expected.username);
    res.json({ token, username: expected.username });
  });

  router.get('/admin/verify', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/admin/overview', requireAdmin, async (_req, res) => {
    const supabase = getSupabaseClient();
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );

    if (supabase) {
      try {
        const state = await fetchSupabasePublicState(supabase);
        const [finRes, issRes] = await Promise.all([
          supabase.from('financial_entries').select('*').order('entry_date', { ascending: false }),
          supabase.from('issues').select('*').order('created_at', { ascending: false }),
        ]);

        if (finRes.error) throw finRes.error;
        if (issRes.error) throw issRes.error;

        res.json({
          orders: state.orders,
          cards: state.cards,
          reviews: state.reviews,
          tapEvents: state.tapEvents,
          financialEntries: (finRes.data ?? []).map(rowToFinancial),
          issues: (issRes.data ?? []).map(rowToIssue),
          systemHealth: {
            supabaseConnected: true,
            geminiConfigured,
            totalCards: state.cards.length,
            totalOrders: state.orders.length,
            totalReviews: state.reviews.length,
          },
        });
        return;
      } catch (err) {
        console.error('Supabase /admin/overview error:', err);
        res.status(500).json({ error: 'Unable to load admin overview from Supabase.' });
        return;
      }
    }

    res.json({
      orders: store.orders,
      cards: store.cards,
      reviews: store.reviews,
      tapEvents: store.tapEvents,
      financialEntries: localFinancialEntries,
      issues: localIssues,
      systemHealth: {
        supabaseConnected: false,
        geminiConfigured,
        totalCards: store.cards.length,
        totalOrders: store.orders.length,
        totalReviews: store.reviews.length,
      },
    });
  });

  router.patch('/admin/orders/:id', requireAdmin, async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const allowedStatuses = new Set<OrderStatus>([
      'Confirmed',
      'In Design',
      'NFC Encoding',
      'Dispatched',
      'Cancelled',
    ]);
    const allowedPayments = new Set<OrderPaymentStatus>(['Pending', 'Paid', 'Refunded']);

    const nextStatus = allowedStatuses.has(req.body?.status) ? (req.body.status as OrderStatus) : undefined;
    const nextPayment = allowedPayments.has(req.body?.paymentStatus)
      ? (req.body.paymentStatus as OrderPaymentStatus)
      : undefined;

    if (!nextStatus && !nextPayment) {
      res.status(400).json({ error: 'Provide a valid status or paymentStatus update.' });
      return;
    }

    const updatedAt = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const updates: Record<string, unknown> = { updated_at: updatedAt };
      if (nextStatus) updates.status = nextStatus;
      if (nextPayment) updates.payment_status = nextPayment;

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        res.status(404).json({ error: 'Order not found in Supabase.' });
        return;
      }
      res.json({ order: rowToOrder(data) });
      return;
    }

    const idx = store.orders.findIndex((o) => o.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    store.orders[idx] = {
      ...store.orders[idx],
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(nextPayment ? { paymentStatus: nextPayment } : {}),
      updatedAt,
    };
    saveStore(store);
    res.json({ order: store.orders[idx] });
  });

  router.patch('/admin/cards/:id', requireAdmin, async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const allowedActivation = new Set<CardActivationStatus>(['Pending', 'Active', 'Suspended']);
    const nextActivation = allowedActivation.has(req.body?.activationStatus)
      ? (req.body.activationStatus as CardActivationStatus)
      : undefined;
    const nfcUid =
      typeof req.body?.nfcUid === 'string' ? sanitizeString(req.body.nfcUid, 64) : undefined;
    const activationNotes =
      typeof req.body?.activationNotes === 'string'
        ? sanitizeString(req.body.activationNotes, 300)
        : undefined;

    if (!nextActivation && nfcUid === undefined && activationNotes === undefined) {
      res.status(400).json({ error: 'Provide activationStatus, nfcUid, or activationNotes to update.' });
      return;
    }

    const now = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const updates: Record<string, unknown> = { updated_at: now };
      if (nextActivation) {
        updates.activation_status = nextActivation;
        if (nextActivation === 'Active') {
          updates.activated_at = now;
        }
      }
      if (nfcUid !== undefined) updates.nfc_uid = nfcUid;
      if (activationNotes !== undefined) updates.activation_notes = activationNotes;

      const { data, error } = await supabase
        .from('cards')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        res.status(404).json({ error: 'Card not found in Supabase.' });
        return;
      }
      res.json({ card: rowToCard(data) });
      return;
    }

    const idx = store.cards.findIndex((c) => c.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Card not found.' });
      return;
    }
    store.cards[idx] = {
      ...store.cards[idx],
      ...(nextActivation
        ? {
            activationStatus: nextActivation,
            activatedAt: nextActivation === 'Active' ? now : store.cards[idx].activatedAt,
          }
        : {}),
      ...(nfcUid !== undefined ? { nfcUid } : {}),
      ...(activationNotes !== undefined ? { activationNotes } : {}),
      updatedAt: now,
    };
    saveStore(store);
    res.json({ card: store.cards[idx] });
  });

  router.post('/admin/finance', requireAdmin, async (req, res) => {
    const entryType = req.body?.entryType === 'income' ? 'income' : 'expense';
    const category = sanitizeString(req.body?.category, 60) || 'Operations';
    const description = sanitizeString(req.body?.description, 240);
    const amountInr = Math.max(0, Math.round(Number(req.body?.amountInr) || 0));
    const orderId = sanitizeString(req.body?.orderId, 64) || undefined;

    if (!description || amountInr <= 0) {
      res.status(400).json({ error: 'Description and a positive INR amount are required.' });
      return;
    }

    const now = new Date().toISOString();
    const entry: FinancialEntry = {
      id: `fin_${Date.now()}`,
      entryType,
      category,
      description,
      amountInr,
      orderId,
      entryDate: sanitizeString(req.body?.entryDate, 40) || now,
      createdAt: now,
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('financial_entries')
        .insert(financialToRow(entry))
        .select('*')
        .single();
      if (error) {
        res.status(500).json({ error: 'Unable to save financial entry to Supabase.' });
        return;
      }
      res.status(201).json({ entry: rowToFinancial(data) });
      return;
    }

    localFinancialEntries.unshift(entry);
    res.status(201).json({ entry });
  });

  router.delete('/admin/finance/:id', requireAdmin, async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('financial_entries').delete().eq('id', id);
      if (error) {
        res.status(500).json({ error: 'Unable to delete financial entry.' });
        return;
      }
      res.json({ deleted: id });
      return;
    }

    localFinancialEntries = localFinancialEntries.filter((f) => f.id !== id);
    res.json({ deleted: id });
  });

  router.post('/admin/issues', requireAdmin, async (req, res) => {
    const title = sanitizeString(req.body?.title, 120);
    const description = sanitizeString(req.body?.description, 500);
    const category = sanitizeString(req.body?.category, 60) || 'Hardware / NFC';
    const allowedSeverity = new Set<IssueSeverity>(['low', 'medium', 'high', 'critical']);
    const severity = allowedSeverity.has(req.body?.severity)
      ? (req.body.severity as IssueSeverity)
      : 'medium';
    const orderId = sanitizeString(req.body?.orderId, 64) || undefined;
    const cardId = sanitizeString(req.body?.cardId, 64) || undefined;

    if (!title) {
      res.status(400).json({ error: 'Issue title is required.' });
      return;
    }

    const now = new Date().toISOString();
    const issue: AdminIssue = {
      id: `iss_${Date.now()}`,
      orderId,
      cardId,
      title,
      description: description || 'Logged by admin for follow-up.',
      category,
      severity,
      status: 'open',
      resolutionNote: '',
      createdAt: now,
      updatedAt: now,
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('issues')
        .insert(issueToRow(issue))
        .select('*')
        .single();
      if (error) {
        res.status(500).json({ error: 'Unable to create issue in Supabase.' });
        return;
      }
      res.status(201).json({ issue: rowToIssue(data) });
      return;
    }

    localIssues.unshift(issue);
    res.status(201).json({ issue });
  });

  router.patch('/admin/issues/:id', requireAdmin, async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const allowedStatus = new Set<IssueStatus>(['open', 'investigating', 'resolved']);
    const allowedSeverity = new Set<IssueSeverity>(['low', 'medium', 'high', 'critical']);

    const nextStatus = allowedStatus.has(req.body?.status)
      ? (req.body.status as IssueStatus)
      : undefined;
    const nextSeverity = allowedSeverity.has(req.body?.severity)
      ? (req.body.severity as IssueSeverity)
      : undefined;
    const resolutionNote =
      typeof req.body?.resolutionNote === 'string'
        ? sanitizeString(req.body.resolutionNote, 400)
        : undefined;

    const updatedAt = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const updates: Record<string, unknown> = { updated_at: updatedAt };
      if (nextStatus) updates.status = nextStatus;
      if (nextSeverity) updates.severity = nextSeverity;
      if (resolutionNote !== undefined) updates.resolution_note = resolutionNote;

      const { data, error } = await supabase
        .from('issues')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        res.status(404).json({ error: 'Issue not found in Supabase.' });
        return;
      }
      res.json({ issue: rowToIssue(data) });
      return;
    }

    const idx = localIssues.findIndex((i) => i.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    localIssues[idx] = {
      ...localIssues[idx],
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(nextSeverity ? { severity: nextSeverity } : {}),
      ...(resolutionNote !== undefined ? { resolutionNote } : {}),
      updatedAt,
    };
    res.json({ issue: localIssues[idx] });
  });

  router.delete('/admin/issues/:id', requireAdmin, async (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('issues').delete().eq('id', id);
      if (error) {
        res.status(500).json({ error: 'Unable to delete issue.' });
        return;
      }
      res.json({ deleted: id });
      return;
    }

    localIssues = localIssues.filter((i) => i.id !== id);
    res.json({ deleted: id });
  });

  // ===== Hospitality (Restaurant & Hotel Table NFC APIs) =====

  router.get('/hospitality/state', (_req, res) => {
    res.json(hospitalityStore);
  });

  router.post('/hospitality/orders', (req, res) => {
    const body = req.body ?? {};
    const venue: HospitalityVenueMode = body.venue === 'hotel' ? 'hotel' : 'restaurant';
    const tableNumber = sanitizeString(body.tableNumber, 32) || (venue === 'hotel' ? 'Room 408' : 'Table 12');
    const guestName = sanitizeString(body.guestName, 60) || (venue === 'hotel' ? 'In-House Guest' : 'Table Guest');
    const notes = sanitizeString(body.notes, 240);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const items: TableOrderItem[] = rawItems
      .slice(0, 30)
      .map((item: unknown): TableOrderItem | null => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const priceInr = Math.max(0, Math.round(Number(rec.priceInr) || 0));
        const quantity = Math.max(1, Math.min(20, Math.floor(Number(rec.quantity) || 1)));
        const name = sanitizeString(rec.name, 80);
        if (!name || priceInr <= 0) return null;
        return {
          itemId: sanitizeString(rec.itemId, 40) || `item_${Date.now()}`,
          name,
          priceInr,
          quantity,
        };
      })
      .filter((i: TableOrderItem | null): i is TableOrderItem => i !== null);

    if (items.length === 0) {
      res.status(400).json({ error: 'Add at least one menu item before placing an order.' });
      return;
    }

    const subtotalInr = items.reduce((sum, item) => sum + item.priceInr * item.quantity, 0);
    const taxInr = Math.round(subtotalInr * 0.05);
    const totalInr = subtotalInr + taxInr;
    const now = new Date().toISOString();

    const order: HospitalityTableOrder = {
      id: `KOT-${Math.floor(4100 + Math.random() * 5800)}`,
      venue,
      tableNumber,
      guestName,
      items,
      notes,
      subtotalInr,
      taxInr,
      tipInr: 0,
      totalInr,
      splitCount: 1,
      status: 'Received',
      paymentStatus: 'Unpaid',
      createdAt: now,
      updatedAt: now,
    };

    hospitalityStore.orders.unshift(order);
    if (hospitalityStore.orders.length > 100) {
      hospitalityStore.orders = hospitalityStore.orders.slice(0, 100);
    }
    saveHospitalityStore(hospitalityStore);
    res.status(201).json({ order });
  });

  router.patch('/hospitality/orders/:id', (req, res) => {
    const id = sanitizeString(req.params.id, 40);
    const idx = hospitalityStore.orders.findIndex((o) => o.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Table order not found.' });
      return;
    }

    const allowedStatuses = new Set<HospitalityOrderStatus>([
      'Received',
      'Preparing',
      'Served',
      'Cancelled',
    ]);
    const allowedMethods = new Set<HospitalityPaymentMethod>([
      'UPI',
      'Card',
      'Room Charge',
      'Counter',
    ]);

    const current = hospitalityStore.orders[idx];
    const nextStatus = allowedStatuses.has(req.body?.status)
      ? (req.body.status as HospitalityOrderStatus)
      : current.status;
    const tipInr =
      typeof req.body?.tipInr === 'number'
        ? Math.max(0, Math.min(50000, Math.round(req.body.tipInr)))
        : current.tipInr;
    const splitCount =
      typeof req.body?.splitCount === 'number'
        ? Math.max(1, Math.min(12, Math.floor(req.body.splitCount)))
        : current.splitCount;
    const paymentStatus: 'Unpaid' | 'Paid' =
      req.body?.paymentStatus === 'Paid' ? 'Paid' : current.paymentStatus;
    const paymentMethod = allowedMethods.has(req.body?.paymentMethod)
      ? (req.body.paymentMethod as HospitalityPaymentMethod)
      : current.paymentMethod;

    const updated: HospitalityTableOrder = {
      ...current,
      status: nextStatus,
      tipInr,
      splitCount,
      totalInr: current.subtotalInr + current.taxInr + tipInr,
      paymentStatus,
      paymentMethod,
      updatedAt: new Date().toISOString(),
    };

    hospitalityStore.orders[idx] = updated;
    saveHospitalityStore(hospitalityStore);
    res.json({ order: updated });
  });

  router.post('/hospitality/requests', (req, res) => {
    const body = req.body ?? {};
    const venue: HospitalityVenueMode = body.venue === 'hotel' ? 'hotel' : 'restaurant';
    const tableNumber = sanitizeString(body.tableNumber, 32) || (venue === 'hotel' ? 'Room 408' : 'Table 12');
    const allowedTypes = new Set<HospitalityRequestType>([
      'Call Waiter',
      'Fresh Water',
      'Bring Bill',
      'Extra Cutlery',
      'Clean Table',
      'Wi-Fi Help',
      'Housekeeping',
      'Extra Towels',
      'Room Service',
      'Laundry Pickup',
      'Late Checkout',
      'Luggage Help',
    ]);
    const requestType = allowedTypes.has(body.requestType)
      ? (body.requestType as HospitalityRequestType)
      : venue === 'hotel'
        ? 'Room Service'
        : 'Call Waiter';
    const note = sanitizeString(body.note, 200);
    const now = new Date().toISOString();

    const request: HospitalityServiceRequest = {
      id: `REQ-${Math.floor(100 + Math.random() * 899)}`,
      venue,
      tableNumber,
      requestType,
      note,
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };

    hospitalityStore.requests.unshift(request);
    if (hospitalityStore.requests.length > 100) {
      hospitalityStore.requests = hospitalityStore.requests.slice(0, 100);
    }
    saveHospitalityStore(hospitalityStore);
    res.status(201).json({ request });
  });

  router.patch('/hospitality/requests/:id', (req, res) => {
    const id = sanitizeString(req.params.id, 40);
    const idx = hospitalityStore.requests.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Service request not found.' });
      return;
    }

    const allowedStatuses = new Set<HospitalityRequestStatus>(['Open', 'Acknowledged', 'Resolved']);
    const nextStatus = allowedStatuses.has(req.body?.status)
      ? (req.body.status as HospitalityRequestStatus)
      : hospitalityStore.requests[idx].status;

    const updated: HospitalityServiceRequest = {
      ...hospitalityStore.requests[idx],
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    hospitalityStore.requests[idx] = updated;
    saveHospitalityStore(hospitalityStore);
    res.json({ request: updated });
  });

  router.post('/hospitality/reset', (_req, res) => {
    hospitalityStore = createHospitalitySeedState();
    saveHospitalityStore(hospitalityStore);
    res.json(hospitalityStore);
  });

  return router;
}
