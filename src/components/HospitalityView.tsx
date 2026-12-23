import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChefHat,
  Clock,
  Coffee,
  CreditCard,
  Hotel,
  Loader2,
  Minus,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
} from 'lucide-react';
import type {
  CardOrder,
  CustomerReview,
  HospitalityMenuItem,
  HospitalityOrderStatus,
  HospitalityPaymentMethod,
  HospitalityRequestStatus,
  HospitalityRequestType,
  HospitalityServiceRequest,
  HospitalityStatePayload,
  HospitalityTableOrder,
  HospitalityVenueMode,
  NfcCardConfig,
} from '../types';
import { formatInr } from '../constants';
import {
  createHospitalitySeedState,
  formatTimeAgo,
  HOSPITALITY_HARDWARE,
  HOSPITALITY_MENU,
  VENUE_PROFILES,
} from '../lib/hospitalityData';
import { safeParseJson } from '../lib/storage';
import {
  BlurText,
  BorderBeamFrame,
  NfcTapPulseGraphic,
  Reveal,
  ShimmerButton,
  ShinyText,
  SpotlightCard,
} from './ui/MotionPrimitives';

type GuestTab = 'hub' | 'menu' | 'waiter' | 'pay' | 'review';
type StaffTab = 'alerts' | 'orders' | 'bills';

interface HospitalityViewProps {
  cards: NfcCardConfig[];
  onReviewSubmitted: (review: CustomerReview) => void;
  onConfigureInBuilder: (venue: HospitalityVenueMode) => void;
  onOrderInquiry: (payload: {
    venueName: string;
    venueType: HospitalityVenueMode;
    tableCount: number;
    hardwareLabel: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    city: string;
    notes: string;
  }) => Promise<CardOrder>;
  onOpenDashboard: () => void;
}

const HOSPITALITY_FAQS = [
  {
    q: 'Do guests need to download any mobile app or sign up?',
    a: 'No. Guests simply tap their iPhone or Android phone on the table card (or scan the engraved QR backup on the reverse) and the digital menu, waiter call, bill pay, and review hub opens instantly in the browser.',
  },
  {
    q: 'Can we update dish prices, out-of-stock items, or specials without reprinting cards?',
    a: 'Yes. Every TapwithDev NFC table card uses dynamic cloud routing, so menu edits, daily chef specials, UPI links, and Wi-Fi passwords update in real time across every table without changing hardware.',
  },
  {
    q: 'Are the table cards safe for spills, cleaning sprays, and outdoor seating?',
    a: 'Our acrylic table tents and epoxy-sealed NFC discs are completely waterproof, oil-resistant, and scratch-protected for daily restaurant, cafe, poolside, and hotel room use.',
  },
  {
    q: 'How do waiters and kitchen staff receive call alerts and table orders?',
    a: 'Waiter calls and Kitchen Order Tickets (KOT) appear instantaneously on the staff tablet, phone, or billing counter screen—with optional sound chimes, table numbers, and one-tap acknowledge statuses.',
  },
  {
    q: 'How does the Google review flow connect with dining?',
    a: 'Right after paying their bill, guests see a frictionless 1-tap review prompt with an optional AI Review Assistant. Reviews flow straight into your sentiment dashboard so managers catch any issue before the guest leaves.',
  },
];

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // AudioContext blocked or unsupported
  }
}

export function HospitalityView({
  cards,
  onReviewSubmitted,
  onConfigureInBuilder,
  onOrderInquiry,
  onOpenDashboard,
}: HospitalityViewProps) {
  const [venueMode, setVenueMode] = useState<HospitalityVenueMode>('restaurant');
  const [selectedTable, setSelectedTable] = useState<string>(VENUE_PROFILES.restaurant.tables[2]);
  const [guestTab, setGuestTab] = useState<GuestTab>('hub');
  const [staffTab, setStaffTab] = useState<StaffTab>('alerts');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [hospitalityState, setHospitalityState] = useState<HospitalityStatePayload>(() =>
    createHospitalitySeedState()
  );
  const [loadingState, setLoadingState] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Menu & Cart state
  const [menuCategory, setMenuCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderNotes, setOrderNotes] = useState('');
  const [guestName, setGuestName] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Waiter call state
  const [waiterNote, setWaiterNote] = useState('');
  const [sendingRequest, setSendingRequest] = useState<HospitalityRequestType | null>(null);

  // Payment state
  const [tipPercent, setTipPercent] = useState<number>(10);
  const [splitCount, setSplitCount] = useState<number>(1);
  const [paymentMethod, setPaymentMethod] = useState<HospitalityPaymentMethod>('UPI');
  const [payingBill, setPayingBill] = useState(false);
  const [receiptInfo, setReceiptInfo] = useState<{
    orderIds: string[];
    totalInr: number;
    method: HospitalityPaymentMethod;
    splitCount: number;
    paidAt: string;
  } | null>(null);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHighlights, setReviewHighlights] = useState<string[]>(['Fast Service', 'Great Food']);
  const [reviewText, setReviewText] = useState('');
  const [reviewCustomerName, setReviewCustomerName] = useState('');
  const [draftingReview, setDraftingReview] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittedReview, setSubmittedReview] = useState<CustomerReview | null>(null);
  const [aiAssisted, setAiAssisted] = useState(false);

  // Hardware & Quote Calculator state
  const [selectedHardwareId, setSelectedHardwareId] = useState<string>(HOSPITALITY_HARDWARE[0].id);
  const [tableCount, setTableCount] = useState<number>(20);
  const [includeManagedDashboard, setIncludeManagedDashboard] = useState<boolean>(true);
  const [showQrModal, setShowQrModal] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Lead / Trial Order Form
  const [inqVenueName, setInqVenueName] = useState('');
  const [inqContactName, setInqContactName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqCity, setInqCity] = useState('');
  const [inqNotes, setInqNotes] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqError, setInqError] = useState<string | null>(null);
  const [inqConfirmed, setInqConfirmed] = useState<CardOrder | null>(null);

  const venue = VENUE_PROFILES[venueMode];

  const notify = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/hospitality/state');
        const parsed = await safeParseJson<HospitalityStatePayload>(res);
        if (active && parsed.ok && parsed.data && Array.isArray(parsed.data.orders)) {
          setHospitalityState(parsed.data);
        }
      } catch {
        // Fallback to seed state cleanly
      } finally {
        if (active) setLoadingState(false);
      }
    })();
    return () => {
      active = false;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSwitchVenue = (nextMode: HospitalityVenueMode) => {
    setVenueMode(nextMode);
    setSelectedTable(VENUE_PROFILES[nextMode].tables[nextMode === 'restaurant' ? 2 : 1]);
    setMenuCategory('All');
    setMenuSearch('');
    setCart({});
    setReceiptInfo(null);
    setSubmittedReview(null);
    setReviewHighlights(
      nextMode === 'restaurant'
        ? ['Fast Service', 'Great Food']
        : ['Quick Room Service', 'Clean Suite']
    );
    setPaymentMethod(nextMode === 'hotel' ? 'Room Charge' : 'UPI');
    setGuestTab('hub');
  };

  const venueMenu = useMemo(
    () => HOSPITALITY_MENU.filter((m) => m.venue === venueMode),
    [venueMode]
  );

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return venueMenu.filter((item) => {
      if (menuCategory !== 'All' && item.category !== menuCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [venueMenu, menuCategory, vegOnly, menuSearch]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const item = HOSPITALITY_MENU.find((m) => m.id === itemId);
        return item ? { item, qty } : null;
      })
      .filter((x): x is { item: HospitalityMenuItem; qty: number } => x !== null);
  }, [cart]);

  const cartCount = cartEntries.reduce((sum, e) => sum + e.qty, 0);
  const cartSubtotal = cartEntries.reduce((sum, e) => sum + e.item.priceInr * e.qty, 0);

  const venueOrders = useMemo(
    () => hospitalityState.orders.filter((o) => o.venue === venueMode),
    [hospitalityState.orders, venueMode]
  );
  const venueRequests = useMemo(
    () => hospitalityState.requests.filter((r) => r.venue === venueMode),
    [hospitalityState.requests, venueMode]
  );

  const openAlertsCount = venueRequests.filter((r) => r.status !== 'Resolved').length;
  const activeOrdersCount = venueOrders.filter(
    (o) => o.status === 'Received' || o.status === 'Preparing'
  ).length;
  const collectedRevenue = venueOrders
    .filter((o) => o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + o.totalInr, 0);
  const unpaidOrdersForTable = venueOrders.filter(
    (o) => o.tableNumber === selectedTable && o.paymentStatus === 'Unpaid' && o.status !== 'Cancelled'
  );
  const latestRequestForTable = venueRequests.find(
    (r) => r.tableNumber === selectedTable && r.status !== 'Resolved'
  );
  const activeOrderForTable = venueOrders.find(
    (o) => o.tableNumber === selectedTable && o.status !== 'Served' && o.status !== 'Cancelled'
  );

  const tableSubtotal = unpaidOrdersForTable.reduce((sum, o) => sum + o.subtotalInr, 0);
  const tableTax = unpaidOrdersForTable.reduce((sum, o) => sum + o.taxInr, 0);
  const computedTip = Math.round((tableSubtotal * tipPercent) / 100);
  const tableGrandTotal = tableSubtotal + tableTax + computedTip;
  const perPersonAmount = Math.ceil(tableGrandTotal / Math.max(1, splitCount));

  const adjustCartQty = (itemId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[itemId] ?? 0) + delta);
      if (next === 0) {
        const clone = { ...prev };
        delete clone[itemId];
        return clone;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const handlePlaceTableOrder = async () => {
    if (cartEntries.length === 0) return;
    setPlacingOrder(true);
    const payload = {
      venue: venueMode,
      tableNumber: selectedTable,
      guestName: guestName.trim() || (venueMode === 'hotel' ? 'In-House Guest' : 'Table Guest'),
      notes: orderNotes.trim(),
      items: cartEntries.map(({ item, qty }) => ({
        itemId: item.id,
        name: item.name,
        priceInr: item.priceInr,
        quantity: qty,
      })),
    };

    try {
      const res = await fetch('/api/hospitality/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const parsed = await safeParseJson<{ order: HospitalityTableOrder }>(res);
      const order: HospitalityTableOrder =
        parsed.ok && parsed.data?.order
          ? parsed.data.order
          : {
              id: `KOT-${Math.floor(4100 + Math.random() * 5800)}`,
              venue: venueMode,
              tableNumber: payload.tableNumber,
              guestName: payload.guestName,
              items: payload.items,
              notes: payload.notes,
              subtotalInr: cartSubtotal,
              taxInr: Math.round(cartSubtotal * 0.05),
              tipInr: 0,
              totalInr: cartSubtotal + Math.round(cartSubtotal * 0.05),
              splitCount: 1,
              status: 'Received',
              paymentStatus: 'Unpaid',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

      setHospitalityState((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
      setCart({});
      setOrderNotes('');
      setReceiptInfo(null);
      setStaffTab('orders');
      if (soundEnabled) playSoftChime();
      notify(`Order ${order.id} sent live from ${selectedTable} to Kitchen Console!`);
      setGuestTab('hub');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSendWaiterRequest = async (type: HospitalityRequestType) => {
    setSendingRequest(type);
    const payload = {
      venue: venueMode,
      tableNumber: selectedTable,
      requestType: type,
      note: waiterNote.trim(),
    };
    try {
      const res = await fetch('/api/hospitality/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const parsed = await safeParseJson<{ request: HospitalityServiceRequest }>(res);
      const request: HospitalityServiceRequest =
        parsed.ok && parsed.data?.request
          ? parsed.data.request
          : {
              id: `REQ-${Math.floor(100 + Math.random() * 899)}`,
              venue: venueMode,
              tableNumber: payload.tableNumber,
              requestType: payload.requestType,
              note: payload.note,
              status: 'Open',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

      setHospitalityState((prev) => ({ ...prev, requests: [request, ...prev.requests] }));
      setWaiterNote('');
      setStaffTab('alerts');
      if (soundEnabled) playSoftChime();
      notify(`${type} alert sent from ${selectedTable} — visible on Staff Console!`);
    } finally {
      setSendingRequest(null);
    }
  };

  const handleStaffRequestStatus = async (id: string, status: HospitalityRequestStatus) => {
    setHospitalityState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r
      ),
    }));
    try {
      await fetch(`/api/hospitality/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch {
      // keep optimistic update
    }
    notify(`Alert ${id} marked ${status}`);
  };

  const handleStaffOrderStatus = async (id: string, status: HospitalityOrderStatus) => {
    setHospitalityState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === id ? { ...o, status, updatedAt: new Date().toISOString() } : o
      ),
    }));
    try {
      await fetch(`/api/hospitality/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch {
      // keep optimistic update
    }
    notify(`Order ${id} moved to ${status}`);
  };

  const handlePayTableBill = async () => {
    if (unpaidOrdersForTable.length === 0) return;
    setPayingBill(true);
    try {
      const orderIds = unpaidOrdersForTable.map((o) => o.id);
      const updatedOrders = await Promise.all(
        unpaidOrdersForTable.map(async (ord, idx) => {
          const shareTip = idx === 0 ? computedTip : 0;
          const body = {
            paymentStatus: 'Paid' as const,
            paymentMethod,
            tipInr: shareTip,
            splitCount,
            status: ord.status === 'Received' ? 'Served' : ord.status,
          };
          try {
            const res = await fetch(`/api/hospitality/orders/${ord.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            });
            const parsed = await safeParseJson<{ order: HospitalityTableOrder }>(res);
            if (parsed.ok && parsed.data?.order) return parsed.data.order;
          } catch {
            // fallback optimistic update
          }
          return {
            ...ord,
            ...body,
            totalInr: ord.subtotalInr + ord.taxInr + shareTip,
            updatedAt: new Date().toISOString(),
          };
        })
      );

      const updatedMap = new Map(updatedOrders.map((o) => [o.id, o]));
      setHospitalityState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => updatedMap.get(o.id) ?? o),
      }));
      setReceiptInfo({
        orderIds,
        totalInr: tableGrandTotal,
        method: paymentMethod,
        splitCount,
        paidAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      });
      setStaffTab('bills');
      if (soundEnabled) playSoftChime();
      notify(`Payment of ${formatInr(tableGrandTotal)} confirmed via ${paymentMethod}!`);
    } finally {
      setPayingBill(false);
    }
  };

  const handleDraftTableReview = async () => {
    setDraftingReview(true);
    try {
      const res = await fetch('/api/ai/assist-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: venue.name,
          category: venueMode === 'hotel' ? 'Hotel & Hospitality' : 'Restaurant & Fine Dining',
          tagline: venue.tagline,
          rating: reviewRating,
          highlights: reviewHighlights,
          notes: `Ordered from ${selectedTable} using NFC table card`,
          tone: 'Natural & Warm',
        }),
      });
      const parsed = await safeParseJson<{ draft: string }>(res);
      if (parsed.ok && parsed.data?.draft) {
        setReviewText(parsed.data.draft);
        setAiAssisted(true);
        notify('AI review draft ready — edit or submit to Google & Dashboard!');
      }
    } finally {
      setDraftingReview(false);
    }
  };

  const handleSubmitTableReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) {
      notify('Tap "Draft Review with AI" or type a quick note first.');
      return;
    }
    setSubmittingReview(true);
    const matchingCard =
      cards.find((c) => c.id === venue.cardId) ??
      cards.find((c) => c.category.toLowerCase().includes('restaurant') || c.category.toLowerCase().includes('hotel')) ??
      cards[0];

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: matchingCard?.id ?? 'card_saffron_bistro',
          businessName: venue.name,
          customerName: reviewCustomerName.trim() || `${selectedTable} Guest`,
          rating: reviewRating,
          reviewText: reviewText.trim(),
          aiAssisted,
          highlights: reviewHighlights,
        }),
      });
      const parsed = await safeParseJson<{ review: CustomerReview }>(res);
      if (parsed.ok && parsed.data?.review) {
        setSubmittedReview(parsed.data.review);
        onReviewSubmitted(parsed.data.review);
        setReviewText('');
        notify('Review submitted & scored in your Sentiment Dashboard!');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/hospitality/reset', { method: 'POST' });
      const parsed = await safeParseJson<HospitalityStatePayload>(res);
      if (parsed.ok && parsed.data) {
        setHospitalityState(parsed.data);
      } else {
        setHospitalityState(createHospitalitySeedState());
      }
    } catch {
      setHospitalityState(createHospitalitySeedState());
    }
    setCart({});
    setOrderNotes('');
    setReceiptInfo(null);
    setSubmittedReview(null);
    setReviewText('');
    setGuestTab('hub');
    setStaffTab('alerts');
    notify('Demo data reset — ready for your next pitch!');
  };

  // Pricing Calculator
  const selectedHw =
    HOSPITALITY_HARDWARE.find((h) => h.id === selectedHardwareId) ?? HOSPITALITY_HARDWARE[0];
  const discountRate = tableCount >= 50 ? 0.15 : tableCount >= 25 ? 0.1 : 0;
  const rawHardwareTotal = selectedHw.pricePerUnit * tableCount;
  const discountInr = Math.round(rawHardwareTotal * discountRate);
  const finalHardwareTotal = rawHardwareTotal - discountInr;
  const softwareSetupInr = includeManagedDashboard ? 4999 : 0;
  const rolloutEstimateTotal = finalHardwareTotal + softwareSetupInr;

  const handleSubmitInquiry = async (e: FormEvent) => {
    e.preventDefault();
    setInqError(null);
    if (!inqVenueName.trim() || !inqContactName.trim() || !inqPhone.trim() || !inqEmail.trim()) {
      setInqError('Please fill in venue name, your name, WhatsApp/phone, and email.');
      return;
    }
    setInqSubmitting(true);
    try {
      const order = await onOrderInquiry({
        venueName: inqVenueName.trim(),
        venueType: venueMode,
        tableCount,
        hardwareLabel: selectedHw.name,
        contactName: inqContactName.trim(),
        contactPhone: inqPhone.trim(),
        contactEmail: inqEmail.trim(),
        city: inqCity.trim() || 'India',
        notes:
          inqNotes.trim() ||
          `${selectedHw.name} rollout for ${tableCount} ${venueMode === 'hotel' ? 'rooms' : 'tables'} (Est. ${formatInr(rolloutEstimateTotal)}).`,
      });
      setInqConfirmed(order);
      setInqVenueName('');
      setInqNotes('');
      notify(`Quote request ${order.id} saved — visible in Admin Console.`);
    } catch (err) {
      setInqError(err instanceof Error ? err.message : 'Unable to submit quote request.');
    } finally {
      setInqSubmitting(false);
    }
  };

  const reviewTagOptions =
    venueMode === 'restaurant'
      ? ['Fast Service', 'Great Food', 'Easy Bill Pay', 'Waiter Speed', 'Clean Table', 'Slow Service']
      : ['Quick Room Service', 'Clean Suite', 'Helpful Staff', 'Easy Checkout', 'Housekeeping', 'Noise Issue'];

  return (
    <div className="bg-[#FAFAFA]">
      {/* Live Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl bg-zinc-950 text-white text-xs font-medium shadow-xl border border-zinc-800 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Hospitality Pitch Hero */}
      <section className="relative overflow-hidden bg-grid-subtle border-b border-zinc-200/70">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[720px] h-[380px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(29,78,216,0.16) 0%, rgba(96,165,250,0.08) 50%, transparent 75%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-12 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white border border-blue-200/80 shadow-[0_2px_10px_-4px_rgba(29,78,216,0.2)]">
              <UtensilsCrossed className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <ShinyText>Smart NFC Solution for Restaurants, Cafes &amp; Hotels</ShinyText>
            </span>
            <h1
              className="font-display font-semibold tracking-tight text-zinc-950 leading-[1.05]"
              style={{ fontSize: 'clamp(2.15rem, 3.9vw, 3.55rem)' }}
            >
              <BlurText text="One table card for menu, ordering, bill pay, waiter call & reviews." />
            </h1>
            <p className="text-base lg:text-lg text-zinc-600 leading-relaxed max-w-2xl">
              Give every dining table and hotel room a single waterproof NFC card. Guests tap once
              with zero app download to browse your digital menu, place orders, call staff, split
              &amp; pay the bill on UPI, and post AI-assisted Google reviews.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <ShimmerButton
                type="button"
                variant="cobalt"
                onClick={() =>
                  document.getElementById('live-table-demo')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="px-6 py-3 text-sm"
              >
                Try Live Table &amp; Waiter Demo
                <ArrowRight className="w-4 h-4" />
              </ShimmerButton>
              <button
                type="button"
                onClick={() =>
                  document.getElementById('table-pricing')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg transition-all active:scale-[0.98] shadow-[0_2px_8px_-4px_rgba(0,0,0,0.08)]"
              >
                Calculate Table Rollout Cost
              </button>
            </div>
          </div>

          {/* 4-Step Capability Summary Card */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {[
              { icon: UtensilsCrossed, title: 'Digital Menu', sub: 'Opens in under 1 sec' },
              { icon: ShoppingBag, title: 'Table Ordering', sub: 'Routes live to kitchen' },
              { icon: BellRing, title: 'Waiter Calling', sub: 'Water, bill & room alerts' },
              { icon: CreditCard, title: 'UPI & Bill Pay', sub: 'Tips + split bill built in' },
            ].map((item) => (
              <SpotlightCard
                key={item.title}
                className="p-4 rounded-xl border border-zinc-200 bg-white"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-lg bg-zinc-950 text-white flex items-center justify-center">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <p className="font-display text-sm font-semibold text-zinc-950">{item.title}</p>
                  <p className="text-xs text-zinc-500">{item.sub}</p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>

        {/* ROI Proof Strip */}
        <Reveal delay={0.1} className="mt-12 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              0 Apps
            </p>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              Works instantly on iPhone &amp; Android via NFC tap or QR backup
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              35% Faster
            </p>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              Table turnaround when guests order, summon waiters &amp; pay at table
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              3× Reviews
            </p>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              More verified Google &amp; TripAdvisor reviews prompted right after checkout
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              24/7 Live
            </p>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              Edit menu items, prices &amp; offers anytime with zero card reprinting
            </p>
          </div>
        </Reveal>
        </div>
      </section>

      {/* Live Two-Screen Interactive Pitch Simulator */}
      <section
        id="live-table-demo"
        className="border-t border-zinc-200 bg-white py-14 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#1D4ED8]">
                Interactive Owner Demo · Synced in Real Time
              </p>
              <h2 className="mt-1.5 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
                Try it as a guest on the left — watch staff receive it live on the right.
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Every dish ordered, waiter alert tapped, or bill paid on the phone hits the staff
                console immediately. Switch between Restaurant Table and Hotel Room modes below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Venue Mode Toggle */}
              <div className="inline-flex p-1 rounded-lg bg-zinc-100 border border-zinc-200">
                <button
                  type="button"
                  onClick={() => handleSwitchVenue('restaurant')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    venueMode === 'restaurant'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  Restaurant Table
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchVenue('hotel')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    venueMode === 'hotel'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <Hotel className="w-3.5 h-3.5" />
                  Hotel Room
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  soundEnabled
                    ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950'
                }`}
                title="Play soft chime when waiter call or order arrives"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                Chime {soundEnabled ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-600 hover:text-zinc-950"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Demo
              </button>
            </div>
          </div>

          {/* Two-Column Simulator Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT: Guest NFC Phone Experience */}
            <div className="lg:col-span-5 flex flex-col items-center space-y-3">
              <div className="w-full max-w-[400px] flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                  <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Guest Phone View</span>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="table-select" className="text-[11px] text-zinc-500">
                    {venue.tableLabel}:
                  </label>
                  <select
                    id="table-select"
                    value={selectedTable}
                    onChange={(e) => {
                      setSelectedTable(e.target.value);
                      setReceiptInfo(null);
                    }}
                    className="px-2.5 py-1 text-xs font-mono font-medium bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {venue.tables.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mobile Hardware Frame */}
              <div className="w-full max-w-[400px] rounded-[2.25rem] bg-zinc-950 p-2.5 shadow-2xl border border-zinc-800">
                <div className="rounded-[1.75rem] bg-[#FAFAFA] overflow-hidden flex flex-col min-h-[640px] max-h-[680px]">
                  {/* Phone Status Bar */}
                  <div className="bg-zinc-950 text-white px-5 py-2 flex items-center justify-between text-[10px] font-mono shrink-0">
                    <span>9:41</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-[9px] text-zinc-300">
                      NFC Tapped · {selectedTable}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wifi className="w-3 h-3" /> 5G
                    </span>
                  </div>

                  {/* Venue Header */}
                  <div
                    className="px-4 py-3.5 text-white shrink-0"
                    style={{ backgroundColor: venue.accentColor }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-white/80">
                          {venueMode === 'hotel' ? 'Smart Suite Hub' : 'Smart Table Card'} ·{' '}
                          {selectedTable}
                        </p>
                        <h3 className="font-display text-lg font-semibold leading-tight truncate">
                          {venue.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowQrModal((prev) => !prev)}
                        aria-label="Toggle table QR code preview"
                        className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors shrink-0"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* QR Modal Overlay inside phone */}
                  {showQrModal && (
                    <div className="mx-3 mt-3 p-3.5 rounded-xl bg-white border border-zinc-200 flex items-center gap-3 shrink-0 shadow-sm">
                      <div className="w-14 h-14 rounded-lg bg-zinc-950 p-1.5 shrink-0 flex items-center justify-center">
                        <QrCode className="w-11 h-11 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-950">
                          NFC + QR Backup ({selectedTable})
                        </p>
                        <p className="text-[10px] font-mono text-zinc-500 truncate mt-0.5">
                          tapwithdev.in/{venueMode}/{selectedTable.toLowerCase().replace(/\s+/g, '-')}
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-1">
                          Wi-Fi: <strong className="text-zinc-800">{venue.wifiSsid}</strong> · Pass:{' '}
                          <span className="font-mono">{venue.wifiCode}</span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Scrollable Phone Content */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {/* Live Status Banner if table has active waiter alert or order */}
                    {(latestRequestForTable || activeOrderForTable) && (
                      <div className="space-y-2">
                        {latestRequestForTable && (
                          <div
                            className={`px-3 py-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                              latestRequestForTable.status === 'Acknowledged'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 font-medium truncate">
                              <BellRing className="w-3.5 h-3.5 shrink-0" />
                              {latestRequestForTable.requestType}:{' '}
                              {latestRequestForTable.status === 'Acknowledged'
                                ? 'Staff on the way!'
                                : 'Alert sent to staff'}
                            </span>
                            <span className="font-mono text-[10px] shrink-0">
                              {formatTimeAgo(latestRequestForTable.createdAt)}
                            </span>
                          </div>
                        )}
                        {activeOrderForTable && (
                          <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-950 text-[11px] flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-medium truncate">
                              <ChefHat className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                              {activeOrderForTable.id}: {activeOrderForTable.status}
                            </span>
                            <span className="font-mono text-[10px] font-semibold shrink-0">
                              {formatInr(activeOrderForTable.totalInr)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 1: HUB */}
                    {guestTab === 'hub' && (
                      <div className="space-y-4">
                        <p className="text-xs text-zinc-600 leading-relaxed">{venue.tagline}</p>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setGuestTab('menu')}
                            className="p-3.5 rounded-xl bg-white border border-zinc-200 hover:border-[#1D4ED8] text-left space-y-2 transition-colors shadow-xs"
                          >
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
                              <UtensilsCrossed className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">Open Menu &amp; Order</p>
                              <p className="text-[10px] text-zinc-500 mt-0.5">
                                {venueMenu.length} dishes · Live KOT
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGuestTab('waiter')}
                            className="p-3.5 rounded-xl bg-white border border-zinc-200 hover:border-amber-500 text-left space-y-2 transition-colors shadow-xs"
                          >
                            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                              <BellRing className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">
                                {venueMode === 'hotel' ? 'Call Butler / Room' : 'Call Waiter'}
                              </p>
                              <p className="text-[10px] text-zinc-500 mt-0.5">
                                Water, cutlery, bill &amp; more
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGuestTab('pay')}
                            className="p-3.5 rounded-xl bg-white border border-zinc-200 hover:border-emerald-500 text-left space-y-2 transition-colors shadow-xs"
                          >
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                              <CreditCard className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">Pay Bill / Split</p>
                              <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                                {tableGrandTotal > 0 ? `Due ${formatInr(tableGrandTotal)}` : 'UPI, Card & Tip'}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGuestTab('review')}
                            className="p-3.5 rounded-xl bg-white border border-zinc-200 hover:border-zinc-950 text-left space-y-2 transition-colors shadow-xs"
                          >
                            <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-900 flex items-center justify-center">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">Leave a Review</p>
                              <p className="text-[10px] text-zinc-500 mt-0.5">
                                AI-assisted Google review
                              </p>
                            </div>
                          </button>
                        </div>

                        {/* One-Tap Quick Waiter Actions */}
                        <div className="p-3.5 rounded-xl bg-white border border-zinc-200 space-y-2.5">
                          <p className="text-[11px] font-semibold text-zinc-900">
                            Quick One-Tap Assistance
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {venue.requestOptions.slice(0, 3).map((opt) => (
                              <button
                                key={opt.type}
                                type="button"
                                disabled={sendingRequest === opt.type}
                                onClick={() => handleSendWaiterRequest(opt.type)}
                                className="px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-[#FAFAFA] hover:bg-zinc-950 hover:text-white border border-zinc-200 transition-colors disabled:opacity-60"
                              >
                                {sendingRequest === opt.type ? 'Sending...' : opt.shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Free Guest Wi-Fi Card */}
                        <div className="p-3 rounded-xl bg-zinc-950 text-white flex items-center justify-between gap-2 text-[11px]">
                          <div className="min-w-0">
                            <p className="text-zinc-400 text-[10px]">Guest Wi-Fi</p>
                            <p className="font-mono font-medium truncate">
                              {venue.wifiSsid} · {venue.wifiCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(venue.wifiCode).catch(() => {});
                              notify(`Wi-Fi password "${venue.wifiCode}" copied!`);
                            }}
                            className="px-2.5 py-1 rounded-md bg-white text-zinc-950 font-medium text-[10px] shrink-0"
                          >
                            Copy Key
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: MENU & ORDER */}
                    {guestTab === 'menu' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="search"
                              value={menuSearch}
                              onChange={(e) => setMenuSearch(e.target.value)}
                              placeholder="Search dishes..."
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setVegOnly((v) => !v)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium shrink-0 ${
                              vegOnly
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                : 'border-zinc-200 bg-white text-zinc-600'
                            }`}
                          >
                            Veg
                          </button>
                        </div>

                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {venue.categories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setMenuCategory(cat)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors ${
                                menuCategory === cat
                                  ? 'bg-zinc-950 text-white border-zinc-950'
                                  : 'bg-white text-zinc-600 border-zinc-200'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-2">
                          {filteredMenu.map((item) => {
                            const qty = cart[item.id] ?? 0;
                            return (
                              <div
                                key={item.id}
                                className="p-3 rounded-xl bg-white border border-zinc-200 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`w-2.5 h-2.5 rounded-xs border flex items-center justify-center shrink-0 ${
                                        item.isVeg ? 'border-emerald-600' : 'border-red-600'
                                      }`}
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                                        }`}
                                      />
                                    </span>
                                    <p className="text-xs font-semibold text-zinc-950 truncate">
                                      {item.name}
                                    </p>
                                  </div>
                                  <p className="text-[11px] text-zinc-500 leading-snug">
                                    {item.description}
                                  </p>
                                  <div className="flex items-center gap-2 text-[10px]">
                                    <span className="font-mono font-semibold text-zinc-900">
                                      {formatInr(item.priceInr)}
                                    </span>
                                    <span className="text-zinc-400">· {item.prepMinutes}m</span>
                                    {item.badge && (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-medium">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="shrink-0">
                                  {qty === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => adjustCartQty(item.id, 1)}
                                      className="px-3 py-1.5 rounded-lg border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-[11px] font-semibold transition-colors"
                                    >
                                      + Add
                                    </button>
                                  ) : (
                                    <div className="inline-flex items-center rounded-lg bg-zinc-950 text-white">
                                      <button
                                        type="button"
                                        onClick={() => adjustCartQty(item.id, -1)}
                                        aria-label={`Remove one ${item.name}`}
                                        className="p-1.5"
                                      >
                                        <Minus className="w-3 h-3" />
                                      </button>
                                      <span className="px-1.5 text-[11px] font-mono font-semibold tabular-nums">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => adjustCartQty(item.id, 1)}
                                        aria-label={`Add one more ${item.name}`}
                                        className="p-1.5"
                                      >
                                        <Plus className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {cartCount > 0 && (
                          <div className="p-3.5 rounded-xl bg-zinc-950 text-white space-y-2.5 sticky bottom-0">
                            <input
                              type="text"
                              value={guestName}
                              onChange={(e) => setGuestName(e.target.value)}
                              placeholder="Your name (optional)"
                              className="w-full px-2.5 py-1.5 text-[11px] rounded-md bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none"
                            />
                            <input
                              type="text"
                              value={orderNotes}
                              onChange={(e) => setOrderNotes(e.target.value)}
                              placeholder="Cooking note (e.g. less spicy, no onions)"
                              className="w-full px-2.5 py-1.5 text-[11px] rounded-md bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={placingOrder}
                              onClick={handlePlaceTableOrder}
                              className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                              {placingOrder ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Sending Order...
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  Place Order ({cartCount} items) · {formatInr(cartSubtotal)}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 3: CALL WAITER */}
                    {guestTab === 'waiter' && (
                      <div className="space-y-3.5">
                        <div>
                          <p className="text-xs font-semibold text-zinc-950">
                            {venueMode === 'hotel'
                              ? `Room Concierge & Butler — ${selectedTable}`
                              : `Instant Waiter Call — ${selectedTable}`}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            Tap any button below to ping staff immediately without waving across the room.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {venue.requestOptions.map((opt) => (
                            <button
                              key={opt.type}
                              type="button"
                              disabled={sendingRequest === opt.type}
                              onClick={() => handleSendWaiterRequest(opt.type)}
                              className="p-3 rounded-xl bg-white border border-zinc-200 hover:border-[#1D4ED8] hover:bg-blue-50/40 text-left transition-colors disabled:opacity-60 space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <BellRing className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                <span className="text-[9px] font-mono text-zinc-400">{opt.eta}</span>
                              </div>
                              <p className="text-xs font-semibold text-zinc-950">
                                {sendingRequest === opt.type ? 'Pinging...' : opt.shortLabel}
                              </p>
                              <p className="text-[10px] text-zinc-500 leading-snug">{opt.helper}</p>
                            </button>
                          ))}
                        </div>

                        <div className="space-y-1.5">
                          <label htmlFor="waiter-note" className="text-[11px] font-medium text-zinc-700">
                            Optional note for staff
                          </label>
                          <input
                            id="waiter-note"
                            type="text"
                            value={waiterNote}
                            onChange={(e) => setWaiterNote(e.target.value)}
                            placeholder={
                              venueMode === 'hotel'
                                ? 'e.g. 2 extra pillows please'
                                : 'e.g. Need a baby high chair & warm water'
                            }
                            className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                          />
                        </div>

                        {venueRequests.filter((r) => r.tableNumber === selectedTable).length > 0 && (
                          <div className="pt-2 border-t border-zinc-200 space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              Recent Requests ({selectedTable})
                            </p>
                            {venueRequests
                              .filter((r) => r.tableNumber === selectedTable)
                              .slice(0, 3)
                              .map((r) => (
                                <div
                                  key={r.id}
                                  className="px-3 py-2 rounded-lg bg-white border border-zinc-200 flex items-center justify-between text-[11px]"
                                >
                                  <span className="font-medium text-zinc-900">{r.requestType}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                                      r.status === 'Resolved'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : r.status === 'Acknowledged'
                                          ? 'bg-blue-50 text-[#1D4ED8]'
                                          : 'bg-amber-50 text-amber-800'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 4: PAY BILL */}
                    {guestTab === 'pay' && (
                      <div className="space-y-3.5">
                        {receiptInfo ? (
                          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-center">
                            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                            <div>
                              <p className="font-display text-base font-semibold text-emerald-950">
                                Payment Successful (Demo)
                              </p>
                              <p className="text-xs text-emerald-800 mt-0.5">
                                {formatInr(receiptInfo.totalInr)} paid via {receiptInfo.method} at{' '}
                                {receiptInfo.paidAt}
                              </p>
                              {receiptInfo.splitCount > 1 && (
                                <p className="text-[11px] font-mono text-emerald-800 mt-1">
                                  Split {receiptInfo.splitCount} ways ·{' '}
                                  {formatInr(Math.ceil(receiptInfo.totalInr / receiptInfo.splitCount))}{' '}
                                  each
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setGuestTab('review')}
                              className="w-full py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold"
                            >
                              Rate Your Visit &amp; Leave Review
                            </button>
                          </div>
                        ) : unpaidOrdersForTable.length === 0 ? (
                          <div className="p-5 rounded-xl bg-white border border-zinc-200 text-center space-y-3">
                            <Receipt className="w-7 h-7 text-zinc-400 mx-auto" />
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">
                                No unpaid bill on {selectedTable}
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-1">
                                Add an item from the menu (or switch to{' '}
                                {venueMode === 'hotel' ? 'Room 408' : 'Table 04'}) to preview bill
                                split, tip &amp; UPI checkout.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setGuestTab('menu')}
                              className="px-4 py-2 rounded-lg bg-zinc-950 text-white text-xs font-medium"
                            >
                              Browse Menu &amp; Order
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="p-3.5 rounded-xl bg-white border border-zinc-200 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-zinc-950">
                                  {selectedTable} Itemized Bill
                                </span>
                                <span className="font-mono text-[10px] text-zinc-500">
                                  {unpaidOrdersForTable.length} ticket(s)
                                </span>
                              </div>
                              <div className="divide-y divide-zinc-100 text-[11px]">
                                {unpaidOrdersForTable.flatMap((o) =>
                                  o.items.map((item, idx) => (
                                    <div
                                      key={`${o.id}-${idx}`}
                                      className="py-1.5 flex items-center justify-between gap-2"
                                    >
                                      <span className="text-zinc-700 truncate">
                                        {item.quantity}× {item.name}
                                      </span>
                                      <span className="font-mono text-zinc-900 shrink-0">
                                        {formatInr(item.priceInr * item.quantity)}
                                      </span>
                                    </div>
                                  ))
                                )}
                              </div>
                              <div className="pt-2 border-t border-zinc-200 space-y-1 text-[11px]">
                                <div className="flex justify-between text-zinc-500">
                                  <span>Subtotal</span>
                                  <span className="font-mono">{formatInr(tableSubtotal)}</span>
                                </div>
                                <div className="flex justify-between text-zinc-500">
                                  <span>GST (5%)</span>
                                  <span className="font-mono">{formatInr(tableTax)}</span>
                                </div>
                                <div className="flex justify-between text-zinc-500">
                                  <span>Staff Tip ({tipPercent}%)</span>
                                  <span className="font-mono">{formatInr(computedTip)}</span>
                                </div>
                                <div className="pt-1.5 flex justify-between text-sm font-semibold text-zinc-950">
                                  <span>Total</span>
                                  <span className="font-mono">{formatInr(tableGrandTotal)}</span>
                                </div>
                              </div>
                            </div>

                            {/* Tip Selector */}
                            <div className="space-y-1.5">
                              <span className="text-[11px] font-medium text-zinc-700">
                                Add Optional Tip
                              </span>
                              <div className="grid grid-cols-4 gap-1.5">
                                {[0, 5, 10, 15].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setTipPercent(pct)}
                                    className={`py-1.5 rounded-lg text-[11px] font-mono font-medium border ${
                                      tipPercent === pct
                                        ? 'bg-zinc-950 text-white border-zinc-950'
                                        : 'bg-white text-zinc-700 border-zinc-200'
                                    }`}
                                  >
                                    {pct}%
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Split Bill */}
                            <div className="p-3 rounded-xl bg-white border border-zinc-200 flex items-center justify-between">
                              <div>
                                <p className="text-[11px] font-semibold text-zinc-900">Split Bill</p>
                                <p className="text-[10px] font-mono text-zinc-500">
                                  {formatInr(perPersonAmount)} / person
                                </p>
                              </div>
                              <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                                <button
                                  type="button"
                                  onClick={() => setSplitCount((s) => Math.max(1, s - 1))}
                                  aria-label="Decrease split count"
                                  className="p-1.5 text-zinc-700"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2.5 text-xs font-mono font-semibold">
                                  {splitCount}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSplitCount((s) => Math.min(8, s + 1))}
                                  aria-label="Increase split count"
                                  className="p-1.5 text-zinc-700"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Payment Method */}
                            <div className="grid grid-cols-3 gap-1.5">
                              {(venueMode === 'hotel'
                                ? (['UPI', 'Card', 'Room Charge'] as HospitalityPaymentMethod[])
                                : (['UPI', 'Card', 'Counter'] as HospitalityPaymentMethod[])
                              ).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setPaymentMethod(m)}
                                  className={`py-2 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                                    paymentMethod === m
                                      ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                                      : 'border-zinc-200 bg-white text-zinc-700'
                                  }`}
                                >
                                  {m}
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              disabled={payingBill}
                              onClick={handlePayTableBill}
                              className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                              {payingBill ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <CreditCard className="w-3.5 h-3.5" />
                                  Pay {formatInr(tableGrandTotal)} via {paymentMethod}
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {/* TAB 5: GOOGLE REVIEW */}
                    {guestTab === 'review' && (
                      <div className="space-y-3">
                        {submittedReview ? (
                          <div className="p-4 rounded-xl bg-zinc-950 text-white space-y-2.5">
                            <p className="text-xs font-semibold text-emerald-400">
                              Review Recorded &amp; Sentiment Analyzed!
                            </p>
                            <p className="text-[11px] text-zinc-300 leading-relaxed">
                              {submittedReview.sentiment.summary}
                            </p>
                            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                              <span>
                                {submittedReview.sentiment.label.toUpperCase()} ·{' '}
                                {submittedReview.sentiment.emotion}
                              </span>
                              <span>Score {submittedReview.sentiment.score.toFixed(2)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={onOpenDashboard}
                              className="w-full py-2 rounded-lg bg-white text-zinc-950 text-xs font-semibold"
                            >
                              View in Sentiment Dashboard
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={handleSubmitTableReview} className="space-y-3">
                            <div>
                              <p className="text-xs font-semibold text-zinc-950">
                                How was your experience at {selectedTable}?
                              </p>
                              <div className="flex items-center gap-1 mt-1.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setReviewRating(star)}
                                    aria-label={`Rate ${star} stars`}
                                    className="p-1"
                                  >
                                    <Star
                                      className={`w-6 h-6 ${
                                        star <= reviewRating
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-zinc-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {reviewTagOptions.map((tag) => {
                                const active = reviewHighlights.includes(tag);
                                return (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() =>
                                      setReviewHighlights((prev) =>
                                        prev.includes(tag)
                                          ? prev.filter((t) => t !== tag)
                                          : [...prev, tag]
                                      )
                                    }
                                    className={`px-2 py-1 rounded-md text-[10px] font-medium border ${
                                      active
                                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                        : 'border-zinc-200 bg-white text-zinc-700'
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              disabled={draftingReview}
                              onClick={handleDraftTableReview}
                              className="w-full py-2 rounded-lg bg-zinc-950 text-white text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-60"
                            >
                              {draftingReview ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Wand2 className="w-3.5 h-3.5" />
                              )}
                              Draft Review with AI
                            </button>

                            <textarea
                              rows={3}
                              value={reviewText}
                              onChange={(e) => setReviewText(e.target.value)}
                              placeholder="Write your review or use AI draft above..."
                              className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                            />

                            <input
                              type="text"
                              value={reviewCustomerName}
                              onChange={(e) => setReviewCustomerName(e.target.value)}
                              placeholder="Your name (optional)"
                              className="w-full px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                            />

                            <button
                              type="submit"
                              disabled={submittingReview}
                              className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                            >
                              {submittingReview ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              Submit Review to Google &amp; Analytics
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Bottom Tab Navigation inside Guest Phone */}
                  <div className="bg-white border-t border-zinc-200 px-2 py-1.5 grid grid-cols-5 gap-1 shrink-0">
                    {(
                      [
                        { id: 'hub', label: 'Hub', icon: Coffee },
                        { id: 'menu', label: 'Menu', icon: UtensilsCrossed, badge: cartCount },
                        { id: 'waiter', label: 'Waiter', icon: BellRing },
                        { id: 'pay', label: 'Pay', icon: CreditCard },
                        { id: 'review', label: 'Review', icon: Star },
                      ] as Array<{ id: GuestTab; label: string; icon: typeof Coffee; badge?: number }>
                    ).map((t) => {
                      const active = guestTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setGuestTab(t.id)}
                          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                            active ? 'text-[#1D4ED8] bg-blue-50' : 'text-zinc-500 hover:text-zinc-900'
                          }`}
                        >
                          <t.icon className="w-4 h-4" />
                          <span>{t.label}</span>
                          {t.badge ? (
                            <span className="absolute top-0.5 right-2 w-4 h-4 rounded-full bg-zinc-950 text-white text-[9px] font-mono flex items-center justify-center">
                              {t.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Live Staff / Waiter / Kitchen Console */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Live {venueMode === 'hotel' ? 'Concierge & Room Service' : 'Staff & Kitchen'}{' '}
                    Console
                  </span>
                </div>
                <span className="text-[11px] font-mono text-zinc-500">
                  {loadingState ? 'Syncing...' : 'Synced to local API'}
                </span>
              </div>

              <BorderBeamFrame className="shadow-[0_24px_54px_-28px_rgba(9,9,11,0.3)]" innerClassName="bg-[#FAFAFA]">
                {/* Dark Command Header */}
                <div className="bg-zinc-950 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <NfcTapPulseGraphic className="w-10 h-10" />
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                        Merchant Staff Tablet View
                      </p>
                      <h3 className="font-display text-lg font-semibold">{venue.name}</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-right">
                    <div>
                      <p className="text-[10px] text-zinc-400">Active Calls</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-amber-400">
                        {openAlertsCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-400">Open KOTs</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-blue-400">
                        {activeOrdersCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-400">Paid Today</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-emerald-400">
                        {formatInr(collectedRevenue)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Staff Console Tabs */}
                <div className="px-4 py-2.5 bg-white border-b border-zinc-200 flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'alerts', label: 'Waiter Calls', count: openAlertsCount },
                      { id: 'orders', label: 'Orders / KOT', count: activeOrdersCount },
                      { id: 'bills', label: 'Bills & Payments', count: venueOrders.length },
                    ] as Array<{ id: StaffTab; label: string; count: number }>
                  ).map((tab) => {
                    const active = staffTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStaffTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? 'bg-zinc-950 text-white'
                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                            active ? 'bg-white/20 text-white' : 'bg-white text-zinc-700'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Staff Console Feed */}
                <div className="p-4 space-y-3 min-h-[420px] max-h-[540px] overflow-y-auto">
                  {staffTab === 'alerts' && (
                    <>
                      {venueRequests.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-12">
                          No service alerts yet. Tap &ldquo;Call Waiter&rdquo; on the guest phone to test.
                        </p>
                      ) : (
                        venueRequests.map((req) => (
                          <div
                            key={req.id}
                            className={`p-4 rounded-xl border bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              req.status === 'Open'
                                ? 'border-amber-300 ring-1 ring-amber-200/70'
                                : 'border-zinc-200'
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-zinc-950 text-white text-[11px] font-mono font-semibold">
                                  {req.tableNumber}
                                </span>
                                <span className="text-sm font-semibold text-zinc-950">
                                  {req.requestType}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                                    req.status === 'Resolved'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : req.status === 'Acknowledged'
                                        ? 'bg-blue-50 text-[#1D4ED8]'
                                        : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {req.status}
                                </span>
                              </div>
                              {req.note && (
                                <p className="text-xs text-zinc-600">&ldquo;{req.note}&rdquo;</p>
                              )}
                              <p className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {req.id} · {formatTimeAgo(req.createdAt)}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {req.status === 'Open' && (
                                <button
                                  type="button"
                                  onClick={() => handleStaffRequestStatus(req.id, 'Acknowledged')}
                                  className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium whitespace-nowrap"
                                >
                                  On the Way
                                </button>
                              )}
                              {req.status !== 'Resolved' && (
                                <button
                                  type="button"
                                  onClick={() => handleStaffRequestStatus(req.id, 'Resolved')}
                                  className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-medium whitespace-nowrap"
                                >
                                  Mark Done
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </>
                  )}

                  {staffTab === 'orders' && (
                    <>
                      {venueOrders.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-12">
                          No orders yet. Add dishes from the guest phone Menu tab to send a live KOT.
                        </p>
                      ) : (
                        venueOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-4 rounded-xl border border-zinc-200 bg-white space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-zinc-950 text-white text-[11px] font-mono font-semibold">
                                  {ord.tableNumber}
                                </span>
                                <span className="font-mono text-xs font-semibold text-zinc-900">
                                  {ord.id}
                                </span>
                                <span className="text-xs text-zinc-500">· {ord.guestName}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                                    ord.status === 'Served'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : ord.status === 'Preparing'
                                        ? 'bg-blue-50 text-[#1D4ED8]'
                                        : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {ord.status}
                                </span>
                                <span className="font-mono text-xs font-semibold text-zinc-950">
                                  {formatInr(ord.totalInr)}
                                </span>
                              </div>
                            </div>

                            <ul className="space-y-1 text-xs text-zinc-700 border-t border-zinc-100 pt-2">
                              {ord.items.map((item, idx) => (
                                <li key={`${ord.id}-it-${idx}`} className="flex justify-between">
                                  <span>
                                    <strong className="font-mono">{item.quantity}×</strong> {item.name}
                                  </span>
                                  <span className="font-mono text-zinc-500">
                                    {formatInr(item.priceInr * item.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {ord.notes && (
                              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-md px-2.5 py-1.5">
                                Kitchen note: {ord.notes}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] font-mono text-zinc-400">
                                {formatTimeAgo(ord.createdAt)} · Payment: {ord.paymentStatus}
                              </span>
                              <div className="flex items-center gap-2">
                                {ord.status === 'Received' && (
                                  <button
                                    type="button"
                                    onClick={() => handleStaffOrderStatus(ord.id, 'Preparing')}
                                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium"
                                  >
                                    Start Preparing
                                  </button>
                                )}
                                {ord.status === 'Preparing' && (
                                  <button
                                    type="button"
                                    onClick={() => handleStaffOrderStatus(ord.id, 'Served')}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                                  >
                                    Mark Served
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </>
                  )}

                  {staffTab === 'bills' && (
                    <div className="space-y-2.5">
                      {venueOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-3.5 rounded-xl border border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-zinc-950">
                                {ord.tableNumber} · {ord.id}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                                  ord.paymentStatus === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {ord.paymentStatus}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-1">
                              {ord.paymentMethod ? `Paid via ${ord.paymentMethod}` : 'Awaiting checkout'}
                              {ord.tipInr > 0 ? ` · Tip ${formatInr(ord.tipInr)}` : ''}
                              {ord.splitCount > 1 ? ` · Split ${ord.splitCount}×` : ''}
                            </p>
                          </div>
                          <p className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                            {formatInr(ord.totalInr)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </BorderBeamFrame>
            </div>
          </div>
        </div>
      </section>

      {/* Hardware Options & Bulk Table Rollout Calculator */}
      <section id="table-pricing" className="border-t border-zinc-200 bg-[#FAFAFA] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-zinc-500">Hardware &amp; Rollout Pricing</p>
            <h2 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
              Built for busy dining tables, rooftops, and hotel suites.
            </h2>
            <p className="mt-3 text-sm lg:text-base text-zinc-600">
              Select the hardware finish that fits your venue, adjust your table or room count, and
              get an instant estimate with volume discounts.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {HOSPITALITY_HARDWARE.map((hw) => {
              const selected = selectedHardwareId === hw.id;
              return (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => setSelectedHardwareId(hw.id)}
                  className={`p-6 rounded-xl border text-left transition-all flex flex-col justify-between space-y-5 ${
                    selected
                      ? 'border-[#1D4ED8] bg-white ring-2 ring-[#1D4ED8]/15 shadow-sm'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-semibold text-zinc-950">
                        {hw.name}
                      </h3>
                      <span className="font-mono text-base font-semibold text-zinc-950 tabular-nums shrink-0">
                        {formatInr(hw.pricePerUnit)}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-500 mt-1">
                      per unit · min {hw.minQty} units
                    </p>
                    <p className="text-xs text-zinc-600 mt-3">{hw.material}</p>
                    <p className="text-xs text-zinc-500 mt-1">Best for: {hw.bestFor}</p>
                    <ul className="mt-4 space-y-1.5 text-xs text-zinc-700">
                      {hw.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <span
                    className={`inline-flex items-center justify-center py-2 px-3 rounded-lg text-xs font-medium ${
                      selected
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-zinc-100 text-zinc-800'
                    }`}
                  >
                    {selected ? 'Selected for Estimate' : 'Select This Hardware'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quote Estimator + Owner Lead Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl border border-zinc-200 bg-white space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-semibold text-zinc-950">
                  Instant Rollout Calculator
                </h3>
                {discountRate > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-mono font-medium">
                    {Math.round(discountRate * 100)}% Volume Discount
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="table-count-slider" className="font-medium text-zinc-800">
                    Number of {venueMode === 'hotel' ? 'Rooms / Tables' : 'Dining Tables'}
                  </label>
                  <span className="font-mono text-lg font-semibold text-zinc-950 tabular-nums">
                    {tableCount}
                  </span>
                </div>
                <input
                  id="table-count-slider"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={tableCount}
                  onChange={(e) => setTableCount(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8]"
                />
                <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                  <span>10</span>
                  <span>25 (10% off)</span>
                  <span>50 (15% off)</span>
                  <span>100</span>
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#FAFAFA] border border-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeManagedDashboard}
                  onChange={(e) => setIncludeManagedDashboard(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#1D4ED8]"
                />
                <div>
                  <span className="text-sm font-medium text-zinc-950">
                    Include Full Menu Upload, Waiter Console &amp; UPI Setup (+{formatInr(4999)})
                  </span>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Our team uploads your entire menu, configures every table QR/NFC chip, and
                    trains your staff before launch.
                  </p>
                </div>
              </label>

              <dl className="space-y-2.5 text-sm pt-2 border-t border-zinc-200">
                <div className="flex justify-between text-zinc-600">
                  <dt>
                    {selectedHw.name} × {tableCount}
                  </dt>
                  <dd className="font-mono text-zinc-900">{formatInr(rawHardwareTotal)}</dd>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Volume Savings ({Math.round(discountRate * 100)}%)</dt>
                    <dd className="font-mono">-{formatInr(discountInr)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <dt>Onboarding &amp; Staff Console Setup</dt>
                  <dd className="font-mono text-zinc-900">
                    {includeManagedDashboard ? formatInr(4999) : 'Self-managed'}
                  </dd>
                </div>
                <div className="pt-3 border-t border-zinc-200 flex items-baseline justify-between">
                  <dt className="font-display text-base font-semibold text-zinc-950">
                    Estimated One-Time Total
                  </dt>
                  <dd className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                    {formatInr(rolloutEstimateTotal)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onConfigureInBuilder(venueMode)}
                className="w-full py-2.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-sm font-medium text-zinc-900 transition-colors"
              >
                Open Preset in Card Builder
              </button>
            </div>

            {/* Book Free Sample / Quote Form */}
            <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl border border-zinc-900 bg-zinc-950 text-white space-y-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  For Restaurant &amp; Hotel Owners
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold">
                  Book a free live table card demo for your venue.
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  We will encode a custom sample card with your menu &amp; Google Review link so
                  your team can test it on real tables.
                </p>
              </div>

              {inqConfirmed ? (
                <div className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    Demo Request Received ({inqConfirmed.id})
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Thank you! Your inquiry for <strong className="text-white">{inqConfirmed.businessName}</strong>{' '}
                    ({inqConfirmed.quantity} units) has been logged in our order system. Our team
                    will contact you on WhatsApp shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitInquiry} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={inqVenueName}
                      onChange={(e) => setInqVenueName(e.target.value)}
                      placeholder="Restaurant / Hotel Name"
                      className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      required
                      value={inqContactName}
                      onChange={(e) => setInqContactName(e.target.value)}
                      placeholder="Owner / Manager Name"
                      className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="tel"
                      required
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="WhatsApp / Phone (+91)"
                      className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="email"
                      required
                      value={inqEmail}
                      onChange={(e) => setInqEmail(e.target.value)}
                      placeholder="Work Email"
                      className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={inqCity}
                      onChange={(e) => setInqCity(e.target.value)}
                      placeholder="City"
                      className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                    />
                    <div className="px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900/60 border border-zinc-800 text-zinc-300 font-mono">
                      {tableCount} tables · {formatInr(rolloutEstimateTotal)}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={inqNotes}
                    onChange={(e) => setInqNotes(e.target.value)}
                    placeholder="Optional notes (e.g. rooftop cafe, POS name, custom logo finish)"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                  />

                  {inqError && (
                    <p className="text-xs text-red-300 bg-red-950/60 border border-red-900 rounded-lg px-3 py-2">
                      {inqError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={inqSubmitting}
                    className="w-full py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium transition-colors disabled:opacity-60"
                  >
                    {inqSubmitting ? 'Submitting Request...' : 'Request Free Sample & Quote'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Hospitality FAQ */}
      <section className="border-t border-zinc-200 bg-white py-14 lg:py-20">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 space-y-8">
          <div className="text-center">
            <p className="text-xs font-medium text-zinc-500">Common Questions</p>
            <h2 className="mt-2 font-display text-2xl lg:text-3xl font-semibold tracking-tight text-zinc-950">
              Everything restaurant &amp; hotel owners ask before switching.
            </h2>
          </div>

          <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden bg-[#FAFAFA]">
            {HOSPITALITY_FAQS.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={faq.q} className="bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors"
                  >
                    <span className="text-sm font-semibold text-zinc-950">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-sm text-zinc-600 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
