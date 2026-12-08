import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  AppStatePayload,
  CardFinish,
  CardOrder,
  CustomerReview,
  ExtraLink,
  NfcCardConfig,
  SentimentAnalysis,
  SocialPlatformId,
  TapEvent,
} from './src/types.ts';
import { calculateOrderPricing } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets.'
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

function createSeedState(): AppStatePayload {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const defaultCardId = 'card_verve_roasters';
  const salonCardId = 'card_atelier_k';

  const cards: NfcCardConfig[] = [
    {
      id: defaultCardId,
      slug: 'verve-roasters-indiranagar',
      businessName: 'Verve Specialty Roasters',
      category: 'Specialty Cafe & Bakery',
      tagline: 'Single-origin pour overs and sourdough bakes in Indiranagar.',
      googleReviewUrl: 'https://g.page/r/verve-specialty-roasters/review',
      finish: 'obsidian-metal',
      accentColor: '#1D4ED8',
      premiumUpgrade: true,
      aiReviewAssistantEnabled: true,
      extraLinks: [
        {
          id: 'lnk_ig_1',
          platform: 'instagram',
          label: 'Instagram',
          url: 'https://instagram.com/ververoasters',
          enabled: true,
        },
        {
          id: 'lnk_wa_1',
          platform: 'whatsapp',
          label: 'WhatsApp Ordering',
          url: 'https://wa.me/919820012345',
          enabled: true,
        },
        {
          id: 'lnk_web_1',
          platform: 'website',
          label: 'Roastery Website',
          url: 'https://ververoasters.in',
          enabled: true,
        },
      ],
      createdAt: daysAgo(28),
      updatedAt: daysAgo(2),
    },
    {
      id: salonCardId,
      slug: 'atelier-k-studio',
      businessName: 'Atelier K Hair & Skin',
      category: 'Boutique Salon & Wellness',
      tagline: 'Precision styling and scalp rituals by appointment.',
      googleReviewUrl: 'https://g.page/r/atelier-k-studio/review',
      finish: 'brushed-titanium',
      accentColor: '#0F172A',
      premiumUpgrade: false,
      aiReviewAssistantEnabled: true,
      extraLinks: [
        {
          id: 'lnk_ig_2',
          platform: 'instagram',
          label: 'Instagram Portfolio',
          url: 'https://instagram.com/atelierk.studio',
          enabled: true,
        },
        {
          id: 'lnk_yt_2',
          platform: 'youtube',
          label: 'YouTube Care Guides',
          url: 'https://youtube.com/@atelierkstudio',
          enabled: true,
        },
      ],
      createdAt: daysAgo(19),
      updatedAt: daysAgo(4),
    },
  ];

  const orders: CardOrder[] = [
    {
      id: 'ord_twd_1041',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      contactName: 'Rohan Kulkarni',
      contactEmail: 'rohan@ververoasters.in',
      contactPhone: '+91 98450 22190',
      shippingCity: 'Bengaluru',
      finish: 'obsidian-metal',
      quantity: 3,
      extraLinks: cards[0].extraLinks,
      premiumUpgrade: true,
      designNotes: 'Laser-engrave monochrome crest on front face, subtle QR backup on reverse.',
      pricing: calculateOrderPricing(3, 3, true),
      status: 'Dispatched',
      createdAt: daysAgo(26),
    },
    {
      id: 'ord_twd_1042',
      cardId: salonCardId,
      businessName: 'Atelier K Hair & Skin',
      contactName: 'Kavya Nair',
      contactEmail: 'kavya@atelierk.in',
      contactPhone: '+91 98201 77412',
      shippingCity: 'Mumbai',
      finish: 'brushed-titanium',
      quantity: 2,
      extraLinks: cards[1].extraLinks,
      premiumUpgrade: false,
      designNotes: 'Minimalist sans-serif wordmark centered on brushed silver plate.',
      pricing: calculateOrderPricing(2, 2, false),
      status: 'NFC Encoding',
      createdAt: daysAgo(14),
    },
  ];

  const reviews: CustomerReview[] = [
    {
      id: 'rev_101',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Ananya Deshmukh',
      rating: 5,
      reviewText:
        'Tapped the card on the counter and left this in twenty seconds. The Chikmagalur pour-over had crisp citrus notes, and the barista walked me through the roast profile without rushing.',
      aiAssisted: true,
      highlights: ['Coffee Quality', 'Friendly Staff', 'Fast Checkout'],
      sentiment: {
        label: 'positive',
        score: 0.94,
        confidence: 96,
        emotion: 'Delighted',
        topics: ['Product Quality', 'Staff Hospitality', 'Speed'],
        urgency: 'low',
        summary: 'Strong praise for pour-over quality, knowledgeable barista, and frictionless NFC review flow.',
      },
      ownerReply:
        'Thank you Ananya! Glad you enjoyed the Chikmagalur batch—we will pass your kind words along to our baristas.',
      repliedAt: daysAgo(1),
      createdAt: daysAgo(1),
    },
    {
      id: 'rev_102',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Siddharth Menon',
      rating: 5,
      reviewText:
        'Quiet seating for morning work sessions, reliable Wi-Fi, and the almond croissant came out warm. Followed their Instagram right from the tap card to catch weekend cupping slots.',
      aiAssisted: true,
      highlights: ['Ambience', 'Pastries', 'Wi-Fi'],
      sentiment: {
        label: 'positive',
        score: 0.88,
        confidence: 94,
        emotion: 'Satisfied',
        topics: ['Ambience', 'Food Quality', 'Digital Engagement'],
        urgency: 'low',
        summary: 'Customer appreciated workspace comfort, fresh bakery items, and multi-link Instagram discovery.',
      },
      createdAt: daysAgo(3),
    },
    {
      id: 'rev_103',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Meera Iyer',
      rating: 3,
      reviewText:
        'The cold brew tonic was genuinely great, though Saturday morning seating filled up fast and our toast took nearly twenty minutes to arrive.',
      aiAssisted: false,
      highlights: ['Cold Brew', 'Wait Time'],
      sentiment: {
        label: 'neutral',
        score: -0.08,
        confidence: 89,
        emotion: 'Mixed',
        topics: ['Product Quality', 'Wait Time', 'Seating Capacity'],
        urgency: 'medium',
        summary: 'Beverage quality scored high, but weekend kitchen turnaround and seating bottlenecks caused friction.',
      },
      ownerReply:
        'Thanks for flagging the Saturday rush, Meera. We have added a second prep station for weekend mornings so kitchen orders move faster.',
      repliedAt: daysAgo(4),
      createdAt: daysAgo(5),
    },
    {
      id: 'rev_104',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Vikramaditya Rao',
      rating: 2,
      reviewText:
        'Love the espresso usually, but today my oat milk cortado was served lukewarm and the counter felt understaffed during the 11 AM rush.',
      aiAssisted: false,
      highlights: ['Order Accuracy', 'Wait Time'],
      sentiment: {
        label: 'negative',
        score: -0.68,
        confidence: 93,
        emotion: 'Frustrated',
        topics: ['Beverage Temperature', 'Staffing', 'Peak Hours'],
        urgency: 'high',
        summary: 'Loyal customer experienced temperature inconsistency and slow staffing during peak morning service.',
      },
      createdAt: daysAgo(7),
    },
    {
      id: 'rev_105',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Priya Subramanian',
      rating: 5,
      reviewText:
        'Ordered two bags of whole beans through their WhatsApp link after tasting the house blend. Super clean packaging and freshly roasted just two days prior.',
      aiAssisted: true,
      highlights: ['Bean Freshness', 'WhatsApp Ordering'],
      sentiment: {
        label: 'positive',
        score: 0.91,
        confidence: 95,
        emotion: 'Impressed',
        topics: ['Product Quality', 'WhatsApp Ordering', 'Packaging'],
        urgency: 'low',
        summary: 'Repeat retail bean purchase driven directly via NFC card WhatsApp link with high product satisfaction.',
      },
      createdAt: daysAgo(10),
    },
    {
      id: 'rev_106',
      cardId: defaultCardId,
      businessName: 'Verve Specialty Roasters',
      customerName: 'Kabir Sharma',
      rating: 4,
      reviewText:
        'Consistently balanced flat whites and polite counter staff. A couple more power outlets along the window bench would make it a five-star spot.',
      aiAssisted: true,
      highlights: ['Friendly Staff', 'Coffee Quality'],
      sentiment: {
        label: 'positive',
        score: 0.64,
        confidence: 91,
        emotion: 'Content',
        topics: ['Product Quality', 'Staff Hospitality', 'Workspace Amenities'],
        urgency: 'low',
        summary: 'Positive overall review with a constructive facility suggestion regarding power sockets.',
      },
      createdAt: daysAgo(14),
    },
    {
      id: 'rev_107',
      cardId: salonCardId,
      businessName: 'Atelier K Hair & Skin',
      customerName: 'Nisha Bhatia',
      rating: 5,
      reviewText:
        'Booked a scalp treatment and haircut—zero hard-selling, calm music, and my stylist explained every step. Checked out their YouTube care routine from the tap card at reception.',
      aiAssisted: true,
      highlights: ['Consultation', 'Ambience', 'Stylist Skill'],
      sentiment: {
        label: 'positive',
        score: 0.95,
        confidence: 97,
        emotion: 'Delighted',
        topics: ['Service Quality', 'Ambience', 'Trust'],
        urgency: 'low',
        summary: 'High trust and satisfaction driven by transparent consultation and calm studio environment.',
      },
      createdAt: daysAgo(2),
    },
  ];

  const tapEvents: TapEvent[] = [];
  const channels: Array<'review' | SocialPlatformId> = [
    'review',
    'review',
    'review',
    'review',
    'instagram',
    'instagram',
    'whatsapp',
    'website',
  ];

  for (let i = 0; i < 64; i++) {
    const dayOffset = Math.floor((i / 64) * 28);
    tapEvents.push({
      id: `tap_seed_${i}`,
      cardId: i % 5 === 0 ? salonCardId : defaultCardId,
      channel: channels[i % channels.length],
      timestamp: daysAgo(dayOffset),
    });
  }

  return { cards, orders, reviews, tapEvents };
}

function loadStore(): AppStatePayload {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedState();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AppStatePayload;
    if (!Array.isArray(parsed.cards) || !Array.isArray(parsed.reviews)) {
      const seed = createSeedState();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function saveStore(state: AppStatePayload): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist store.json:', err);
  }
}

let store: AppStatePayload = loadStore();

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
    'instagram',
    'whatsapp',
    'youtube',
    'website',
    'twitter',
    'facebook',
    'linkedin',
    'menu',
    'upi',
    'custom',
  ]);
  return input
    .slice(0, 12)
    .map((item, idx) => {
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
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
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
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('GEMINI_API_KEY')) {
    return {
      status: 400,
      message: 'Gemini API key is missing or invalid. Check Settings > Secrets in AI Studio.',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'tapwithdev-api' });
  });

  app.get('/api/state', (_req, res) => {
    res.json(store);
  });

  app.post('/api/cards', (req, res) => {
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
      googleReviewUrl: sanitizeUrl(body.googleReviewUrl) || 'https://g.page/r/tapwithdev/review',
      finish: sanitizeFinish(body.finish),
      accentColor: sanitizeString(body.accentColor, 24) || '#1D4ED8',
      extraLinks: sanitizeExtraLinks(body.extraLinks),
      premiumUpgrade: Boolean(body.premiumUpgrade),
      aiReviewAssistantEnabled: body.aiReviewAssistantEnabled !== false,
      createdAt: now,
      updatedAt: now,
    };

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

  app.post('/api/orders', (req, res) => {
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

    const pricing = calculateOrderPricing(enabledLinks.length, quantity, premiumUpgrade);
    const now = new Date().toISOString();

    const cardId = sanitizeString(body.cardId, 64) || `card_${Date.now()}`;
    const card: NfcCardConfig = {
      id: cardId,
      slug: slugify(businessName),
      businessName,
      category: sanitizeString(body.category, 60) || 'Local Business',
      tagline: sanitizeString(body.tagline, 160) || 'Tap to leave a review and follow our channels.',
      googleReviewUrl: sanitizeUrl(body.googleReviewUrl) || `https://g.page/r/${slugify(businessName)}/review`,
      finish,
      accentColor: sanitizeString(body.accentColor, 24) || '#1D4ED8',
      extraLinks,
      premiumUpgrade,
      aiReviewAssistantEnabled: body.aiReviewAssistantEnabled !== false,
      createdAt: now,
      updatedAt: now,
    };

    const existingIdx = store.cards.findIndex((c) => c.id === cardId);
    if (existingIdx >= 0) {
      card.createdAt = store.cards[existingIdx].createdAt;
      store.cards[existingIdx] = card;
    } else {
      store.cards.unshift(card);
    }

    const order: CardOrder = {
      id: `ord_twd_${Math.floor(1050 + Math.random() * 8900)}`,
      cardId: card.id,
      businessName,
      contactName,
      contactEmail,
      contactPhone,
      shippingCity: shippingCity || 'India',
      finish,
      quantity,
      extraLinks: enabledLinks,
      premiumUpgrade,
      designNotes: sanitizeString(body.designNotes, 400),
      pricing,
      status: premiumUpgrade ? 'In Design' : 'Confirmed',
      createdAt: now,
    };

    store.orders.unshift(order);
    saveStore(store);
    res.status(201).json({ order, card });
  });

  app.post('/api/taps', (req, res) => {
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
    store.tapEvents.unshift(event);
    if (store.tapEvents.length > 500) {
      store.tapEvents = store.tapEvents.slice(0, 500);
    }
    saveStore(store);
    res.status(201).json({ event });
  });

  app.post('/api/ai/assist-review', async (req, res) => {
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

      if (!businessName) {
        res.status(400).json({ error: 'Business name is required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Business: ${businessName} (${category})`,
        `Star Rating: ${rating} out of 5`,
        highlights.length > 0 ? `Customer Highlights: ${highlights.join(', ')}` : '',
        rawNotes ? `Customer Rough Note: "${rawNotes}"` : '',
        `Desired Tone: ${tone}`,
        'Write a single genuine, grounded customer review (2 to 3 natural sentences, 35–65 words) that sounds like a real person wrote it on their phone right after visiting. Avoid clichés, buzzwords, exclamation overload, or marketing fluff. Reflect the star rating honestly.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You help real walk-in customers turn quick impressions into clear, authentic Google reviews in seconds. Output only the review text itself with no quotation marks, prefixes, or commentary.',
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

  app.post('/api/ai/analyze-sentiment', async (req, res) => {
    try {
      const body = req.body ?? {};
      const reviewText = sanitizeString(body.reviewText, 1200);
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 4));
      const businessName = sanitizeString(body.businessName, 80) || 'Business';

      if (!reviewText) {
        res.status(400).json({ error: 'Review text is required for sentiment analysis.' });
        return;
      }

      const sentiment = await analyzeReviewSentimentWithGemini(reviewText, rating, businessName);
      res.json({ sentiment });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/reviews', async (req, res) => {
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

      const sentiment = await analyzeReviewSentimentWithGemini(reviewText, rating, businessName);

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

      store.reviews.unshift(review);
      store.tapEvents.unshift({
        id: `tap_rev_${Date.now()}`,
        cardId,
        channel: 'review',
        timestamp: review.createdAt,
      });
      saveStore(store);

      res.status(201).json({ review });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/suggest-reply', async (req, res) => {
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

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Business: ${businessName}\nCustomer: ${customerName}\nRating: ${rating}/5 (${sentimentLabel})\nReview: "${reviewText}"\n\nWrite a concise, genuine owner reply (2 sentences max) that acknowledges the specific detail mentioned. If negative or neutral, take ownership and offer a constructive next step without sounding robotic or defensive.`,
        config: {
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

  app.post('/api/reviews/:id/reply', (req, res) => {
    const id = sanitizeString(req.params.id, 64);
    const ownerReply = sanitizeString(req.body?.ownerReply, 600);
    if (!ownerReply) {
      res.status(400).json({ error: 'Reply text cannot be empty.' });
      return;
    }

    const idx = store.reviews.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    store.reviews[idx] = {
      ...store.reviews[idx],
      ownerReply,
      repliedAt: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ review: store.reviews[idx] });
  });

  app.post('/api/ai/insights', async (req, res) => {
    try {
      const cardId = sanitizeString(req.body?.cardId, 64);
      const relevantReviews = cardId
        ? store.reviews.filter((r) => r.cardId === cardId)
        : store.reviews;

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

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate an executive customer-sentiment briefing for "${businessName}" based on these ${relevantReviews.length} recent NFC-captured reviews:\n\n${digest}`,
        config: {
          systemInstruction:
            'You are a customer experience strategist at Cosmic Dev AI Agency advising a TapwithDev merchant. Be specific, concrete, and grounded strictly in the provided reviews.',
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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TapwithDev server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TapwithDev server:', err);
  process.exit(1);
});
