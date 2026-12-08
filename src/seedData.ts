import type {
  AppStatePayload,
  CardOrder,
  CustomerReview,
  NfcCardConfig,
  SocialPlatformId,
  TapEvent,
} from './types.ts';
import { calculateOrderPricing } from './types.ts';

export function createSeedState(): AppStatePayload {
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
