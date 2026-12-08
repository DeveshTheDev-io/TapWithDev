import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminIssue,
  AppStatePayload,
  CardOrder,
  CustomerReview,
  FinancialEntry,
  NfcCardConfig,
  TapEvent,
} from '../src/types.ts';
import { createSeedState } from '../src/seedData.ts';

let cachedClient: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;

  const url = process.env.SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    cachedClient = null;
    return null;
  }

  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

export function cardToRow(card: NfcCardConfig) {
  return {
    id: card.id,
    slug: card.slug,
    business_name: card.businessName,
    category: card.category,
    tagline: card.tagline,
    about_bio: card.aboutBio ?? null,
    contact_phone: card.contactPhone ?? null,
    contact_email: card.contactEmail ?? null,
    location: card.location ?? null,
    google_review_url: card.googleReviewUrl,
    hardware_type: card.hardwareType ?? 'review-card',
    finish: card.finish ?? 'obsidian-metal',
    accent_color: card.accentColor ?? '#1D4ED8',
    extra_links: card.extraLinks ?? [],
    services: card.services ?? [],
    premium_upgrade: Boolean(card.premiumUpgrade),
    ai_review_assistant_enabled: card.aiReviewAssistantEnabled !== false,
    activation_status: card.activationStatus ?? 'Pending',
    activated_at: card.activatedAt ?? null,
    nfc_uid: card.nfcUid ?? '',
    owner_name: card.ownerName ?? null,
    owner_phone: card.ownerPhone ?? null,
    owner_email: card.ownerEmail ?? null,
    activation_notes: card.activationNotes ?? '',
    created_at: card.createdAt,
    updated_at: card.updatedAt,
  };
}

export function rowToCard(row: Record<string, unknown>): NfcCardConfig {
  return {
    id: String(row.id),
    slug: String(row.slug),
    businessName: String(row.business_name),
    category: String(row.category ?? 'Local Business'),
    tagline: String(row.tagline ?? ''),
    aboutBio: row.about_bio ? String(row.about_bio) : undefined,
    contactPhone: row.contact_phone ? String(row.contact_phone) : undefined,
    contactEmail: row.contact_email ? String(row.contact_email) : undefined,
    location: row.location ? String(row.location) : undefined,
    googleReviewUrl: String(row.google_review_url ?? 'https://g.page/r/tapwithdev/review'),
    hardwareType: (row.hardware_type as NfcCardConfig['hardwareType']) ?? 'review-card',
    finish: (row.finish as NfcCardConfig['finish']) ?? 'obsidian-metal',
    accentColor: String(row.accent_color ?? '#1D4ED8'),
    extraLinks: Array.isArray(row.extra_links) ? row.extra_links : [],
    services: Array.isArray(row.services) ? row.services : [],
    premiumUpgrade: Boolean(row.premium_upgrade),
    aiReviewAssistantEnabled: row.ai_review_assistant_enabled !== false,
    activationStatus: (row.activation_status as NfcCardConfig['activationStatus']) ?? 'Active',
    activatedAt: row.activated_at ? String(row.activated_at) : undefined,
    nfcUid: row.nfc_uid ? String(row.nfc_uid) : undefined,
    ownerName: row.owner_name ? String(row.owner_name) : undefined,
    ownerPhone: row.owner_phone ? String(row.owner_phone) : undefined,
    ownerEmail: row.owner_email ? String(row.owner_email) : undefined,
    activationNotes: row.activation_notes ? String(row.activation_notes) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function orderToRow(order: CardOrder) {
  return {
    id: order.id,
    card_id: order.cardId || null,
    business_name: order.businessName,
    contact_name: order.contactName,
    contact_email: order.contactEmail,
    contact_phone: order.contactPhone,
    shipping_city: order.shippingCity || 'India',
    hardware_type: order.hardwareType ?? 'review-card',
    finish: order.finish ?? 'obsidian-metal',
    quantity: order.quantity,
    extra_links: order.extraLinks ?? [],
    premium_upgrade: Boolean(order.premiumUpgrade),
    design_notes: order.designNotes ?? '',
    pricing: order.pricing,
    total_inr: order.pricing?.totalInr ?? 0,
    payment_status: order.paymentStatus ?? 'Pending',
    status: order.status ?? 'Confirmed',
    created_at: order.createdAt,
    updated_at: order.updatedAt ?? order.createdAt,
  };
}

export function rowToOrder(row: Record<string, unknown>): CardOrder {
  return {
    id: String(row.id),
    cardId: String(row.card_id ?? ''),
    businessName: String(row.business_name),
    contactName: String(row.contact_name),
    contactEmail: String(row.contact_email),
    contactPhone: String(row.contact_phone),
    shippingCity: String(row.shipping_city ?? 'India'),
    hardwareType: (row.hardware_type as CardOrder['hardwareType']) ?? 'review-card',
    finish: (row.finish as CardOrder['finish']) ?? 'obsidian-metal',
    quantity: Number(row.quantity ?? 1),
    extraLinks: Array.isArray(row.extra_links) ? row.extra_links : [],
    premiumUpgrade: Boolean(row.premium_upgrade),
    designNotes: String(row.design_notes ?? ''),
    pricing: row.pricing as CardOrder['pricing'],
    paymentStatus: (row.payment_status as CardOrder['paymentStatus']) ?? 'Pending',
    status: (row.status as CardOrder['status']) ?? 'Confirmed',
    createdAt: String(row.created_at),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function reviewToRow(review: CustomerReview) {
  return {
    id: review.id,
    card_id: review.cardId || null,
    business_name: review.businessName,
    customer_name: review.customerName,
    rating: review.rating,
    review_text: review.reviewText,
    ai_assisted: Boolean(review.aiAssisted),
    highlights: review.highlights ?? [],
    sentiment: review.sentiment,
    owner_reply: review.ownerReply ?? null,
    replied_at: review.repliedAt ?? null,
    created_at: review.createdAt,
  };
}

export function rowToReview(row: Record<string, unknown>): CustomerReview {
  return {
    id: String(row.id),
    cardId: String(row.card_id ?? ''),
    businessName: String(row.business_name),
    customerName: String(row.customer_name ?? 'Walk-in Customer'),
    rating: Number(row.rating ?? 5),
    reviewText: String(row.review_text ?? ''),
    aiAssisted: Boolean(row.ai_assisted),
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    sentiment: row.sentiment as CustomerReview['sentiment'],
    ownerReply: row.owner_reply ? String(row.owner_reply) : undefined,
    repliedAt: row.replied_at ? String(row.replied_at) : undefined,
    createdAt: String(row.created_at),
  };
}

export function tapEventToRow(event: TapEvent) {
  return {
    id: event.id,
    card_id: event.cardId || null,
    channel: event.channel,
    created_at: event.timestamp,
  };
}

export function rowToTapEvent(row: Record<string, unknown>): TapEvent {
  return {
    id: String(row.id),
    cardId: String(row.card_id ?? ''),
    channel: row.channel as TapEvent['channel'],
    timestamp: String(row.created_at),
  };
}

export function financialToRow(entry: FinancialEntry) {
  return {
    id: entry.id,
    entry_type: entry.entryType,
    category: entry.category,
    description: entry.description,
    amount_inr: entry.amountInr,
    order_id: entry.orderId || null,
    entry_date: entry.entryDate,
    created_at: entry.createdAt,
  };
}

export function rowToFinancial(row: Record<string, unknown>): FinancialEntry {
  return {
    id: String(row.id),
    entryType: (row.entry_type as FinancialEntry['entryType']) ?? 'expense',
    category: String(row.category),
    description: String(row.description),
    amountInr: Number(row.amount_inr ?? 0),
    orderId: row.order_id ? String(row.order_id) : undefined,
    entryDate: String(row.entry_date),
    createdAt: String(row.created_at),
  };
}

export function issueToRow(issue: AdminIssue) {
  return {
    id: issue.id,
    order_id: issue.orderId || null,
    card_id: issue.cardId || null,
    title: issue.title,
    description: issue.description,
    category: issue.category,
    severity: issue.severity,
    status: issue.status,
    resolution_note: issue.resolutionNote ?? '',
    created_at: issue.createdAt,
    updated_at: issue.updatedAt,
  };
}

export function rowToIssue(row: Record<string, unknown>): AdminIssue {
  return {
    id: String(row.id),
    orderId: row.order_id ? String(row.order_id) : undefined,
    cardId: row.card_id ? String(row.card_id) : undefined,
    title: String(row.title),
    description: String(row.description),
    category: String(row.category ?? 'Hardware / NFC'),
    severity: (row.severity as AdminIssue['severity']) ?? 'medium',
    status: (row.status as AdminIssue['status']) ?? 'open',
    resolutionNote: String(row.resolution_note ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createInitialAdminSeed(orders: CardOrder[], cards: NfcCardConfig[]): {
  financialEntries: FinancialEntry[];
  issues: AdminIssue[];
} {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const financialEntries: FinancialEntry[] = [
    {
      id: 'fin_seed_1',
      entryType: 'expense',
      category: 'Hardware & NFC Chips',
      description: 'NTAG424 DNA cards & tabletop NFC standee blank inventory (batch of 50)',
      amountInr: 14500,
      entryDate: daysAgo(27),
      createdAt: daysAgo(27),
    },
    {
      id: 'fin_seed_2',
      entryType: 'expense',
      category: 'Printing & Engraving',
      description: 'Laser engraving & UV matte finish run for Bengaluru / Mumbai orders',
      amountInr: 4200,
      orderId: orders[1]?.id,
      entryDate: daysAgo(25),
      createdAt: daysAgo(25),
    },
    {
      id: 'fin_seed_3',
      entryType: 'expense',
      category: 'Shipping & Courier',
      description: 'BlueDart insured express dispatch labels',
      amountInr: 1150,
      orderId: orders[0]?.id,
      entryDate: daysAgo(24),
      createdAt: daysAgo(24),
    },
  ];

  const issues: AdminIssue[] = [
    {
      id: 'iss_seed_1',
      orderId: orders[2]?.id,
      cardId: cards[2]?.id,
      title: 'Confirm counter standee logo vector before NFC encoding',
      description:
        'Atelier K order is in NFC Encoding stage; verify high-res monochrome SVG crest before final dispatch.',
      category: 'Print / Artwork',
      severity: 'medium',
      status: 'investigating',
      resolutionNote: 'Reached out to Kavya Nair via WhatsApp for vector confirmation.',
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'iss_seed_2',
      orderId: orders[1]?.id,
      cardId: cards[1]?.id,
      title: 'Monitor peak-hour negative review alert (Verve Specialty Roasters)',
      description:
        'High-urgency 2-star review logged regarding lukewarm oat milk cortado during 11 AM rush.',
      category: 'Customer Review',
      severity: 'high',
      status: 'open',
      resolutionNote: '',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
  ];

  return { financialEntries, issues };
}

/**
 * Ensures initial seed records exist in Supabase when the database is freshly created.
 */
export async function ensureSupabaseSeeded(supabase: SupabaseClient): Promise<void> {
  const { count, error } = await supabase
    .from('cards')
    .select('id', { count: 'exact', head: true });

  if (error || (count ?? 0) > 0) {
    return;
  }

  const seed = createSeedState();
  const seededOrders: CardOrder[] = seed.orders.map((ord, idx) => ({
    ...ord,
    paymentStatus: idx < 2 ? 'Paid' : 'Pending',
  }));
  const adminSeed = createInitialAdminSeed(seededOrders, seed.cards);

  await supabase.from('cards').upsert(seed.cards.map(cardToRow), { onConflict: 'id' });
  await supabase.from('orders').upsert(seededOrders.map(orderToRow), { onConflict: 'id' });
  await supabase.from('reviews').upsert(seed.reviews.map(reviewToRow), { onConflict: 'id' });
  await supabase.from('tap_events').upsert(seed.tapEvents.map(tapEventToRow), { onConflict: 'id' });
  await supabase
    .from('financial_entries')
    .upsert(adminSeed.financialEntries.map(financialToRow), { onConflict: 'id' });
  await supabase.from('issues').upsert(adminSeed.issues.map(issueToRow), { onConflict: 'id' });
}

export async function fetchSupabasePublicState(
  supabase: SupabaseClient
): Promise<AppStatePayload> {
  await ensureSupabaseSeeded(supabase);

  const [cardsRes, ordersRes, reviewsRes, tapsRes] = await Promise.all([
    supabase.from('cards').select('*').order('updated_at', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('tap_events').select('*').order('created_at', { ascending: false }).limit(500),
  ]);

  if (cardsRes.error) throw cardsRes.error;
  if (ordersRes.error) throw ordersRes.error;
  if (reviewsRes.error) throw reviewsRes.error;
  if (tapsRes.error) throw tapsRes.error;

  return {
    cards: (cardsRes.data ?? []).map(rowToCard),
    orders: (ordersRes.data ?? []).map(rowToOrder),
    reviews: (reviewsRes.data ?? []).map(rowToReview),
    tapEvents: (tapsRes.data ?? []).map(rowToTapEvent),
  };
}
