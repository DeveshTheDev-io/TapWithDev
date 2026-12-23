import type {
  HospitalityMenuItem,
  HospitalityRequestType,
  HospitalityStatePayload,
  HospitalityVenueMode,
} from '../types.ts';

export interface VenueProfile {
  mode: HospitalityVenueMode;
  cardId: string;
  name: string;
  tagline: string;
  location: string;
  wifiSsid: string;
  wifiCode: string;
  tableLabel: string;
  tables: string[];
  accentColor: string;
  requestOptions: Array<{
    type: HospitalityRequestType;
    shortLabel: string;
    helper: string;
    eta: string;
  }>;
  categories: string[];
}

export const VENUE_PROFILES: Record<HospitalityVenueMode, VenueProfile> = {
  restaurant: {
    mode: 'restaurant',
    cardId: 'card_saffron_bistro',
    name: 'Saffron Courtyard Bistro',
    tagline: 'Modern Indian kitchen, craft mocktails & wood-fired flatbreads.',
    location: 'Indiranagar, Bengaluru',
    wifiSsid: 'SaffronGuest_5G',
    wifiCode: 'spice2026',
    tableLabel: 'Table',
    tables: ['Table 04', 'Table 08', 'Table 12', 'VIP Booth 2', 'Patio 06'],
    accentColor: '#1D4ED8',
    categories: ['All', 'Starters', 'Mains', 'Breads', 'Drinks', 'Desserts'],
    requestOptions: [
      { type: 'Call Waiter', shortLabel: 'Call Waiter', helper: 'Server visits your table', eta: '~1 min' },
      { type: 'Fresh Water', shortLabel: 'Refill Water', helper: 'Chilled or room temp', eta: '~2 min' },
      { type: 'Bring Bill', shortLabel: 'Request Bill', helper: 'Printed or digital check', eta: '~2 min' },
      { type: 'Extra Cutlery', shortLabel: 'Extra Cutlery', helper: 'Plates, spoons & napkins', eta: '~2 min' },
      { type: 'Clean Table', shortLabel: 'Clear Plates', helper: 'Clear empty dishes now', eta: '~2 min' },
      { type: 'Wi-Fi Help', shortLabel: 'Wi-Fi Access', helper: 'Instant password & support', eta: 'Instant' },
    ],
  },
  hotel: {
    mode: 'hotel',
    cardId: 'card_meridian_hotel',
    name: 'The Meridian Grand Hotel',
    tagline: 'Boutique business & leisure suites with tap-to-concierge dining.',
    location: 'Bandra Kurla Complex, Mumbai',
    wifiSsid: 'Meridian_Suite_5G',
    wifiCode: 'stay408',
    tableLabel: 'Room',
    tables: ['Room 204', 'Room 408', 'Suite 701', 'Pool Cabana 3', 'Lobby Lounge 1'],
    accentColor: '#0F172A',
    categories: ['All', 'In-Room Dining', 'Breakfast', 'Beverages', 'Desserts'],
    requestOptions: [
      { type: 'Housekeeping', shortLabel: 'Housekeeping', helper: 'Turn-down or room tidy', eta: '~10 min' },
      { type: 'Extra Towels', shortLabel: 'Extra Towels', helper: 'Fresh bath & hand towels', eta: '~7 min' },
      { type: 'Room Service', shortLabel: 'Call Butler', helper: 'In-room dining assistance', eta: '~3 min' },
      { type: 'Laundry Pickup', shortLabel: 'Laundry Pickup', helper: 'Express press & wash', eta: '~12 min' },
      { type: 'Late Checkout', shortLabel: 'Late Checkout', helper: 'Request 2 PM extension', eta: 'Front Desk' },
      { type: 'Luggage Help', shortLabel: 'Bell Desk', helper: 'Checkout bag assistance', eta: '~5 min' },
    ],
  },
};

export const HOSPITALITY_MENU: HospitalityMenuItem[] = [
  // Restaurant Menu
  {
    id: 'm_r1',
    venue: 'restaurant',
    name: 'Truffle Malai Broccoli',
    category: 'Starters',
    description: 'Char-grilled florets in cardamom cream with toasted almonds.',
    priceInr: 420,
    isVeg: true,
    badge: 'Bestseller',
    prepMinutes: 12,
  },
  {
    id: 'm_r2',
    venue: 'restaurant',
    name: 'Smoked Butter Chicken Kulcha',
    category: 'Starters',
    description: 'Tandoor-baked mini flatbreads stuffed with rich makhani chicken.',
    priceInr: 490,
    isVeg: false,
    badge: 'Chef Pick',
    prepMinutes: 14,
  },
  {
    id: 'm_r3',
    venue: 'restaurant',
    name: 'Crispy Lotus Stem Honey Chilli',
    category: 'Starters',
    description: 'Wok-tossed lotus crisps glazed with wildflower honey and sesame.',
    priceInr: 380,
    isVeg: true,
    prepMinutes: 10,
  },
  {
    id: 'm_r4',
    venue: 'restaurant',
    name: 'Slow-Simmered Dal Saffron',
    category: 'Mains',
    description: '24-hour black lentils finished with cultured butter and kasuri methi.',
    priceInr: 520,
    isVeg: true,
    badge: 'Signature',
    prepMinutes: 15,
  },
  {
    id: 'm_r5',
    venue: 'restaurant',
    name: 'Awadhi Dum Chicken Biryani',
    category: 'Mains',
    description: 'Aged basmati layered with saffron, mint, and burhani raita.',
    priceInr: 640,
    isVeg: false,
    badge: 'Bestseller',
    prepMinutes: 20,
  },
  {
    id: 'm_r6',
    venue: 'restaurant',
    name: 'Burrata Paneer Lababdar',
    category: 'Mains',
    description: 'Creamy roasted tomato gravy topped with pulled fresh burrata.',
    priceInr: 560,
    isVeg: true,
    prepMinutes: 16,
  },
  {
    id: 'm_r7',
    venue: 'restaurant',
    name: 'Garlic Butter Naan Basket',
    category: 'Breads',
    description: 'Assortment of 2 garlic naans and 1 flaky lachha paratha.',
    priceInr: 240,
    isVeg: true,
    prepMinutes: 8,
  },
  {
    id: 'm_r8',
    venue: 'restaurant',
    name: 'Kokum Yuzu Spritz',
    category: 'Drinks',
    description: 'House-infused coastal kokum, sparkling yuzu, and black salt rim.',
    priceInr: 260,
    isVeg: true,
    badge: 'Refreshing',
    prepMinutes: 5,
  },
  {
    id: 'm_r9',
    venue: 'restaurant',
    name: 'Cold Brew Tonic Espresso',
    category: 'Drinks',
    description: 'Single-estate Chikmagalur cold brew poured over botanical tonic.',
    priceInr: 290,
    isVeg: true,
    prepMinutes: 4,
  },
  {
    id: 'm_r10',
    venue: 'restaurant',
    name: 'Saffron Pistachio Tres Leches',
    category: 'Desserts',
    description: 'Chilled sponge soaked in saffron milk with roasted pistachio crumble.',
    priceInr: 360,
    isVeg: true,
    badge: 'Chef Pick',
    prepMinutes: 6,
  },

  // Hotel In-Room Dining & Lounge Menu
  {
    id: 'm_h1',
    venue: 'hotel',
    name: 'Grand Club Sandwich',
    category: 'In-Room Dining',
    description: 'Triple-decker sourdough with herbed chicken, fried egg, and fries.',
    priceInr: 680,
    isVeg: false,
    badge: '24/7 Favorite',
    prepMinutes: 18,
  },
  {
    id: 'm_h2',
    venue: 'hotel',
    name: 'Truffle Wild Mushroom Risotto',
    category: 'In-Room Dining',
    description: 'Carnaroli rice with porcini mushrooms, parmesan crisp, and chives.',
    priceInr: 820,
    isVeg: true,
    badge: 'Chef Pick',
    prepMinutes: 22,
  },
  {
    id: 'm_h3',
    venue: 'hotel',
    name: 'Executive Indian Thali',
    category: 'In-Room Dining',
    description: 'Dal tadka, paneer masala, jeera rice, 2 phulkas, raita, and gulab jamun.',
    priceInr: 790,
    isVeg: true,
    prepMinutes: 20,
  },
  {
    id: 'm_h4',
    venue: 'hotel',
    name: 'Artisan Breakfast Basket',
    category: 'Breakfast',
    description: 'Croissant, sourdough toast, butter, seasonal fruit bowl, and fresh juice.',
    priceInr: 590,
    isVeg: true,
    badge: 'Morning',
    prepMinutes: 12,
  },
  {
    id: 'm_h5',
    venue: 'hotel',
    name: 'Masala Dosa with Chutneys',
    category: 'Breakfast',
    description: 'Crisp fermented crepe with spiced potato, coconut chutney, and sambar.',
    priceInr: 440,
    isVeg: true,
    prepMinutes: 15,
  },
  {
    id: 'm_h6',
    venue: 'hotel',
    name: 'Signature Cappuccino Pot',
    category: 'Beverages',
    description: 'Double-shot arabica espresso with silky micro-foam (serves 2).',
    priceInr: 340,
    isVeg: true,
    prepMinutes: 8,
  },
  {
    id: 'm_h7',
    venue: 'hotel',
    name: 'Fresh Watermelon Mint Cooler',
    category: 'Beverages',
    description: 'Cold-pressed melon juice served chilled over clear ice.',
    priceInr: 310,
    isVeg: true,
    prepMinutes: 6,
  },
  {
    id: 'm_h8',
    venue: 'hotel',
    name: 'Warm Belgian Chocolate Fondant',
    category: 'Desserts',
    description: 'Molten dark chocolate cake paired with Madagascar vanilla gelato.',
    priceInr: 490,
    isVeg: true,
    badge: 'Popular',
    prepMinutes: 14,
  },
];

export const HOSPITALITY_HARDWARE = [
  {
    id: 'table-tent',
    name: 'Acrylic NFC Table Tent',
    pricePerUnit: 850,
    minQty: 10,
    material: 'Scratch-resistant frosted acrylic + dual NTAG424',
    bestFor: 'Cafes, Fine Dining & Casual Restaurants',
    features: ['Laser-engraved table number', 'NFC tap + QR backup', 'Menu, Order, Pay, Waiter & Review'],
  },
  {
    id: 'waterproof-coaster',
    name: 'Spill-Proof NFC Table Disc',
    pricePerUnit: 490,
    minQty: 15,
    material: 'Epoxy-sealed 3M adhesive waterproof disc',
    bestFor: 'Pubs, Rooftops, QSR & High-Turn Tables',
    features: ['Oil, water & heat resistant', 'Sticks flush on wood or marble', 'Instant menu & waiter alert'],
  },
  {
    id: 'hotel-desk-stand',
    name: 'Hotel Suite Concierge Standee',
    pricePerUnit: 1150,
    minQty: 10,
    material: 'Brushed obsidian metal + walnut base',
    bestFor: 'Hotels, Resorts, Boutique Suites & Lounges',
    features: ['In-room dining + housekeeping', 'One-tap Wi-Fi & reception call', 'Google & TripAdvisor review link'],
  },
] as const;

export function createHospitalitySeedState(): HospitalityStatePayload {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  return {
    orders: [
      {
        id: 'KOT-4012',
        venue: 'restaurant',
        tableNumber: 'Table 04',
        guestName: 'Aarav Mehta',
        items: [
          { itemId: 'm_r1', name: 'Truffle Malai Broccoli', priceInr: 420, quantity: 1 },
          { itemId: 'm_r5', name: 'Awadhi Dum Chicken Biryani', priceInr: 640, quantity: 1 },
          { itemId: 'm_r8', name: 'Kokum Yuzu Spritz', priceInr: 260, quantity: 2 },
        ],
        notes: 'Serve spritz with starters, medium spice on biryani.',
        subtotalInr: 1580,
        taxInr: 79,
        tipInr: 0,
        totalInr: 1659,
        splitCount: 2,
        status: 'Preparing',
        paymentStatus: 'Unpaid',
        createdAt: minsAgo(9),
        updatedAt: minsAgo(4),
      },
      {
        id: 'KOT-4011',
        venue: 'restaurant',
        tableNumber: 'Table 08',
        guestName: 'Neha Kapoor',
        items: [
          { itemId: 'm_r4', name: 'Slow-Simmered Dal Saffron', priceInr: 520, quantity: 1 },
          { itemId: 'm_r7', name: 'Garlic Butter Naan Basket', priceInr: 240, quantity: 1 },
          { itemId: 'm_r10', name: 'Saffron Pistachio Tres Leches', priceInr: 360, quantity: 1 },
        ],
        notes: '',
        subtotalInr: 1120,
        taxInr: 56,
        tipInr: 112,
        totalInr: 1288,
        splitCount: 1,
        status: 'Served',
        paymentStatus: 'Paid',
        paymentMethod: 'UPI',
        createdAt: minsAgo(34),
        updatedAt: minsAgo(12),
      },
      {
        id: 'KOT-9021',
        venue: 'hotel',
        tableNumber: 'Room 408',
        guestName: 'Karan Verma',
        items: [
          { itemId: 'm_h1', name: 'Grand Club Sandwich', priceInr: 680, quantity: 1 },
          { itemId: 'm_h6', name: 'Signature Cappuccino Pot', priceInr: 340, quantity: 1 },
        ],
        notes: 'Please ring softly, work call in progress.',
        subtotalInr: 1020,
        taxInr: 51,
        tipInr: 0,
        totalInr: 1071,
        splitCount: 1,
        status: 'Preparing',
        paymentStatus: 'Unpaid',
        createdAt: minsAgo(11),
        updatedAt: minsAgo(5),
      },
    ],
    requests: [
      {
        id: 'REQ-882',
        venue: 'restaurant',
        tableNumber: 'Table 04',
        requestType: 'Fresh Water',
        note: '2 glasses chilled water please',
        status: 'Open',
        createdAt: minsAgo(2),
        updatedAt: minsAgo(2),
      },
      {
        id: 'REQ-881',
        venue: 'restaurant',
        tableNumber: 'VIP Booth 2',
        requestType: 'Bring Bill',
        note: 'Ready to pay via UPI',
        status: 'Acknowledged',
        createdAt: minsAgo(6),
        updatedAt: minsAgo(3),
      },
      {
        id: 'REQ-941',
        venue: 'hotel',
        tableNumber: 'Suite 701',
        requestType: 'Extra Towels',
        note: '2 pool towels requested',
        status: 'Open',
        createdAt: minsAgo(4),
        updatedAt: minsAgo(4),
      },
    ],
  };
}

export function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}
