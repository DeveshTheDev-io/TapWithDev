import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Database,
  IndianRupee,
  Loader2,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Wifi,
} from 'lucide-react';
import type {
  AdminIssue,
  CardActivationStatus,
  CardOrder,
  CustomerReview,
  FinancialEntry,
  IssueSeverity,
  IssueStatus,
  NfcCardConfig,
  OrderPaymentStatus,
  OrderStatus,
  TapEvent,
} from '../types';
import { formatInr, formatShortDate, HARDWARE_CATALOG } from '../constants';
import { safeParseJson } from '../lib/storage';

const ADMIN_TOKEN_KEY = 'tapwithdev_admin_token_v1';

interface AdminOverviewResponse {
  orders: CardOrder[];
  cards: NfcCardConfig[];
  reviews: CustomerReview[];
  tapEvents: TapEvent[];
  financialEntries: FinancialEntry[];
  issues: AdminIssue[];
  systemHealth: {
    supabaseConnected: boolean;
    geminiConfigured: boolean;
    totalCards: number;
    totalOrders: number;
    totalReviews: number;
  };
}

interface AdminPanelViewProps {
  onBackToSite: () => void;
  onOrdersChanged: () => void;
}

export function AdminPanelView({ onBackToSite, onOrdersChanged }: AdminPanelViewProps) {
  const [token, setToken] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'cards' | 'finance' | 'issues'>('orders');

  // Orders filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | OrderPaymentStatus>('all');

  // Cards & Activation state
  const [cardSearch, setCardSearch] = useState('');
  const [cardStatusFilter, setCardStatusFilter] = useState<'all' | CardActivationStatus>('all');
  const [uidDrafts, setUidDrafts] = useState<Record<string, string>>({});
  const [cardNoteDrafts, setCardNoteDrafts] = useState<Record<string, string>>({});
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [updatingCardId, setUpdatingCardId] = useState<string | null>(null);

  // Finance form state
  const [finType, setFinType] = useState<'expense' | 'income'>('expense');
  const [finCategory, setFinCategory] = useState('Hardware & NFC Chips');
  const [finAmount, setFinAmount] = useState('');
  const [finOrderId, setFinOrderId] = useState('');
  const [finDesc, setFinDesc] = useState('');
  const [savingFin, setSavingFin] = useState(false);

  // Issue form state
  const [issueTitle, setIssueTitle] = useState('');
  const [issueCategory, setIssueCategory] = useState('Hardware / NFC');
  const [issueSeverity, setIssueSeverity] = useState<IssueSeverity>('medium');
  const [issueOrderId, setIssueOrderId] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueFilter, setIssueFilter] = useState<'all' | IssueStatus>('all');
  const [savingIssue, setSavingIssue] = useState(false);
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 2600);
  };

  const fetchOverview = async (activeToken: string) => {
    if (!activeToken) return;
    setLoadingOverview(true);
    setActionError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        try {
          window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        } catch {
          // ignore
        }
        setToken('');
        setOverview(null);
        setLoadingOverview(false);
        return;
      }
      const parsed = await safeParseJson<AdminOverviewResponse>(res);
      if (!parsed.ok || !parsed.data) {
        throw new Error(parsed.error || 'Failed to load admin overview.');
      }
      setOverview(parsed.data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOverview(token);
    }
  }, [token]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const parsed = await safeParseJson<{ token: string; username: string }>(res);
      if (!parsed.ok || !parsed.data?.token) {
        throw new Error(parsed.error || 'Invalid credentials.');
      }
      try {
        window.sessionStorage.setItem(ADMIN_TOKEN_KEY, parsed.data.token);
      } catch {
        // ignore
      }
      setToken(parsed.data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // ignore
    }
    setToken('');
    setOverview(null);
  };

  const handleUpdateOrder = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: OrderPaymentStatus }
  ) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const parsed = await safeParseJson<{ order: CardOrder }>(res);
      if (!parsed.ok || !parsed.data?.order) {
        throw new Error(parsed.error || 'Unable to update order.');
      }
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) => (o.id === orderId ? parsed.data!.order : o)),
            }
          : prev
      );
      onOrdersChanged();
      showNotice(`Updated order ${orderId}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Order update failed.');
    }
  };

  const handleUpdateCard = async (
    cardId: string,
    updates: {
      activationStatus?: CardActivationStatus;
      nfcUid?: string;
      activationNotes?: string;
    }
  ) => {
    setActionError(null);
    setUpdatingCardId(cardId);
    try {
      const res = await fetch(`/api/admin/cards/${cardId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const parsed = await safeParseJson<{ card: NfcCardConfig }>(res);
      if (!parsed.ok || !parsed.data?.card) {
        throw new Error(parsed.error || 'Unable to update card activation.');
      }
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              cards: prev.cards.map((c) => (c.id === cardId ? parsed.data!.card : c)),
            }
          : prev
      );
      onOrdersChanged();
      showNotice(
        updates.activationStatus
          ? `${parsed.data.card.businessName} marked ${updates.activationStatus}`
          : `Saved NFC details for ${parsed.data.card.businessName}`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Card update failed.');
    } finally {
      setUpdatingCardId(null);
    }
  };

  const handleAddFinance = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const amount = Number(finAmount);
    if (!finDesc.trim() || !Number.isFinite(amount) || amount <= 0) {
      setActionError('Enter a valid description and positive INR amount.');
      return;
    }
    setSavingFin(true);
    try {
      const res = await fetch('/api/admin/finance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entryType: finType,
          category: finCategory,
          description: finDesc.trim(),
          amountInr: Math.round(amount),
          orderId: finOrderId || undefined,
        }),
      });
      const parsed = await safeParseJson<{ entry: FinancialEntry }>(res);
      if (!parsed.ok || !parsed.data?.entry) {
        throw new Error(parsed.error || 'Unable to save financial entry.');
      }
      setOverview((prev) =>
        prev ? { ...prev, financialEntries: [parsed.data!.entry, ...prev.financialEntries] } : prev
      );
      setFinAmount('');
      setFinDesc('');
      setFinOrderId('');
      showNotice('Financial entry recorded in Supabase');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save financial entry.');
    } finally {
      setSavingFin(false);
    }
  };

  const handleDeleteFinance = async (id: string) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/finance/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Unable to remove entry.');
      setOverview((prev) =>
        prev
          ? { ...prev, financialEntries: prev.financialEntries.filter((f) => f.id !== id) }
          : prev
      );
      showNotice('Financial entry removed');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  const handleCreateIssue = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!issueTitle.trim()) {
      setActionError('Enter a clear issue title.');
      return;
    }
    setSavingIssue(true);
    try {
      const res = await fetch('/api/admin/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: issueTitle.trim(),
          category: issueCategory,
          severity: issueSeverity,
          orderId: issueOrderId || undefined,
          description: issueDesc.trim(),
        }),
      });
      const parsed = await safeParseJson<{ issue: AdminIssue }>(res);
      if (!parsed.ok || !parsed.data?.issue) {
        throw new Error(parsed.error || 'Unable to log issue.');
      }
      setOverview((prev) =>
        prev ? { ...prev, issues: [parsed.data!.issue, ...prev.issues] } : prev
      );
      setIssueTitle('');
      setIssueDesc('');
      setIssueOrderId('');
      showNotice('Issue logged in Supabase');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to create issue.');
    } finally {
      setSavingIssue(false);
    }
  };

  const handleUpdateIssue = async (
    id: string,
    updates: { status?: IssueStatus; severity?: IssueSeverity; resolutionNote?: string }
  ) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/issues/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const parsed = await safeParseJson<{ issue: AdminIssue }>(res);
      if (!parsed.ok || !parsed.data?.issue) {
        throw new Error(parsed.error || 'Unable to update issue.');
      }
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              issues: prev.issues.map((i) => (i.id === id ? parsed.data!.issue : i)),
            }
          : prev
      );
      showNotice('Issue updated');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update issue.');
    }
  };

  const handleDeleteIssue = async (id: string) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/issues/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Unable to delete issue.');
      setOverview((prev) =>
        prev ? { ...prev, issues: prev.issues.filter((i) => i.id !== id) } : prev
      );
      showNotice('Issue removed');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete issue.');
    }
  };

  const stats = useMemo(() => {
    const orders = overview?.orders ?? [];
    const entries = overview?.financialEntries ?? [];
    const issues = overview?.issues ?? [];
    const reviews = overview?.reviews ?? [];

    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalUnits = activeOrders.reduce((acc, o) => acc + o.quantity, 0);
    const grossOrderValue = activeOrders.reduce((acc, o) => acc + o.pricing.totalInr, 0);
    const collectedRevenue = activeOrders
      .filter((o) => (o.paymentStatus ?? 'Pending') === 'Paid')
      .reduce((acc, o) => acc + o.pricing.totalInr, 0);
    const pendingReceivables = activeOrders
      .filter((o) => (o.paymentStatus ?? 'Pending') === 'Pending')
      .reduce((acc, o) => acc + o.pricing.totalInr, 0);
    const refundedAmount = orders
      .filter((o) => o.paymentStatus === 'Refunded')
      .reduce((acc, o) => acc + o.pricing.totalInr, 0);

    const extraIncome = entries
      .filter((e) => e.entryType === 'income')
      .reduce((acc, e) => acc + e.amountInr, 0);
    const totalExpenses = entries
      .filter((e) => e.entryType === 'expense')
      .reduce((acc, e) => acc + e.amountInr, 0);
    const netProfit = collectedRevenue + extraIncome - totalExpenses;

    const hardwareBreakdown = HARDWARE_CATALOG.map((hw) => {
      const matching = activeOrders.filter((o) => (o.hardwareType ?? 'review-card') === hw.id);
      return {
        name: hw.name,
        ordersCount: matching.length,
        units: matching.reduce((acc, o) => acc + o.quantity, 0),
        revenue: matching.reduce((acc, o) => acc + o.pricing.totalInr, 0),
      };
    });

    const openIssuesCount = issues.filter((i) => i.status !== 'resolved').length;
    const flaggedReviews = reviews.filter(
      (r) => r.rating <= 2 || r.sentiment.urgency === 'high'
    );
    const pendingPaymentOrders = activeOrders.filter(
      (o) => (o.paymentStatus ?? 'Pending') === 'Pending'
    );

    return {
      totalOrders: orders.length,
      totalUnits,
      grossOrderValue,
      collectedRevenue,
      pendingReceivables,
      refundedAmount,
      extraIncome,
      totalExpenses,
      netProfit,
      hardwareBreakdown,
      openIssuesCount,
      flaggedReviews,
      pendingPaymentOrders,
    };
  }, [overview]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (overview?.orders ?? []).filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (paymentFilter !== 'all' && (o.paymentStatus ?? 'Pending') !== paymentFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.businessName.toLowerCase().includes(q) ||
        o.contactName.toLowerCase().includes(q) ||
        o.contactEmail.toLowerCase().includes(q) ||
        o.contactPhone.toLowerCase().includes(q) ||
        o.shippingCity.toLowerCase().includes(q)
      );
    });
  }, [overview, orderSearch, orderStatusFilter, paymentFilter]);

  const filteredIssues = useMemo(() => {
    return (overview?.issues ?? []).filter((i) =>
      issueFilter === 'all' ? true : i.status === issueFilter
    );
  }, [overview, issueFilter]);

  const cardDirectory = useMemo(() => {
    const cards = overview?.cards ?? [];
    const orders = overview?.orders ?? [];
    const reviews = overview?.reviews ?? [];
    const taps = overview?.tapEvents ?? [];
    const q = cardSearch.trim().toLowerCase();

    return cards
      .map((card) => {
        const cardTaps = taps.filter((t) => t.cardId === card.id);
        const reviewTaps = cardTaps.filter((t) => t.channel === 'review').length;
        const channelTaps = cardTaps.length - reviewTaps;
        const channelCounts = new Map<string, number>();
        for (const t of cardTaps) {
          channelCounts.set(t.channel, (channelCounts.get(t.channel) ?? 0) + 1);
        }
        const topChannels = Array.from(channelCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4);

        const cardOrders = orders.filter((o) => o.cardId === card.id);
        const latestOrder = cardOrders[0];
        const cardReviews = reviews.filter((r) => r.cardId === card.id);
        const avgRating =
          cardReviews.length > 0
            ? cardReviews.reduce((acc, r) => acc + r.rating, 0) / cardReviews.length
            : 0;

        const customerName = card.ownerName || latestOrder?.contactName || 'Unassigned';
        const customerPhone =
          card.ownerPhone || card.contactPhone || latestOrder?.contactPhone || '—';
        const customerEmail =
          card.ownerEmail || card.contactEmail || latestOrder?.contactEmail || '—';
        const customerCity = card.location || latestOrder?.shippingCity || '—';
        const status: CardActivationStatus = card.activationStatus ?? 'Active';

        return {
          card,
          status,
          totalTaps: cardTaps.length,
          reviewTaps,
          channelTaps,
          topChannels,
          recentTaps: cardTaps.slice(0, 8),
          lastTappedAt: cardTaps[0]?.timestamp,
          cardOrders,
          reviewsCount: cardReviews.length,
          avgRating,
          customerName,
          customerPhone,
          customerEmail,
          customerCity,
        };
      })
      .filter((entry) => {
        if (cardStatusFilter !== 'all' && entry.status !== cardStatusFilter) return false;
        if (!q) return true;
        return (
          entry.card.businessName.toLowerCase().includes(q) ||
          entry.card.slug.toLowerCase().includes(q) ||
          entry.customerName.toLowerCase().includes(q) ||
          entry.customerPhone.toLowerCase().includes(q) ||
          entry.customerEmail.toLowerCase().includes(q) ||
          (entry.card.nfcUid ?? '').toLowerCase().includes(q)
        );
      });
  }, [overview, cardSearch, cardStatusFilter]);

  const cardSummary = useMemo(() => {
    const cards = overview?.cards ?? [];
    const activeCount = cards.filter((c) => (c.activationStatus ?? 'Active') === 'Active').length;
    const pendingCount = cards.filter((c) => c.activationStatus === 'Pending').length;
    const suspendedCount = cards.filter((c) => c.activationStatus === 'Suspended').length;
    const totalTaps = (overview?.tapEvents ?? []).length;
    return { activeCount, pendingCount, suspendedCount, totalTaps };
  }, [overview]);

  // Login Gate Screen
  if (!token) {
    return (
      <section className="max-w-md mx-auto px-6 py-20">
        <div className="p-7 rounded-2xl border border-zinc-200 bg-white shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Site
            </button>
          </div>

          <div>
            <p className="text-xs font-mono text-zinc-500">Restricted Operations Console</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-zinc-950">
              TapwithDev Admin Sign In
            </h1>
            <p className="mt-1.5 text-xs text-zinc-500">
              Access Supabase order records, financial management, and operational issue tracking.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Admin"
                className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Unlock Admin Panel'
              )}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 lg:px-8 py-10 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-zinc-950 text-white">
              <Lock className="w-3 h-3" /> Admin Console
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono ${
                overview?.systemHealth.supabaseConnected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <Database className="w-3 h-3" />
              {overview?.systemHealth.supabaseConnected ? 'Supabase Live' : 'Local Store'}
            </span>
          </div>
          <h1 className="mt-2 font-display text-2xl lg:text-3xl font-semibold text-zinc-950">
            Orders, Financial Management & Issues
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchOverview(token)}
            disabled={loadingOverview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Storefront
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {actionError && (
        <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {actionError}
        </p>
      )}
      {actionNotice && (
        <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
          {actionNotice}
        </p>
      )}

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Total Orders Received</span>
            <Package className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {stats.totalOrders}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{stats.totalUnits} total hardware units</p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Gross Order Value</span>
            <IndianRupee className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {formatInr(stats.grossOrderValue)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {formatInr(stats.pendingReceivables)} pending collection
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Net Profit (Collected − Expenses)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              stats.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatInr(stats.netProfit)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Expenses: {formatInr(stats.totalExpenses)}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Open Issues & Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {stats.openIssuesCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            +{stats.flaggedReviews.length} urgent reviews · {stats.pendingPaymentOrders.length}{' '}
            unpaid
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-zinc-100 border border-zinc-200 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'orders' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Orders ({stats.totalOrders})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cards')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'cards' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Cards & Activation ({overview?.cards.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'finance' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Financial Management
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('issues')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'issues' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Issues & Health ({stats.openIssuesCount})
        </button>
      </div>

      {/* TAB 1B: CARDS, TAP COUNTS & ACTIVATION */}
      {activeTab === 'cards' && (
        <div className="space-y-6">
          {/* Card Summary Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Active NFC Cards</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                {cardSummary.activeCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Pending Activation</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                {cardSummary.pendingCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Suspended Cards</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-red-700 tabular-nums">
                {cardSummary.suspendedCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-white">
              <p className="text-xs text-zinc-500">Total Taps Across All Cards</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                {cardSummary.totalTaps}
              </p>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  NFC Card Activation, Tap Telemetry & Customer Directory ({cardDirectory.length})
                </h2>
                <p className="text-xs text-zinc-500">
                  Activate or suspend NFC cards, assign NTAG UIDs, inspect exact tap counts, and view attached customer data.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={cardSearch}
                    onChange={(e) => setCardSearch(e.target.value)}
                    placeholder="Search card, UID, customer..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-[#FAFAFA] border border-zinc-200 rounded-md w-56 focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <select
                  aria-label="Filter by activation status"
                  value={cardStatusFilter}
                  onChange={(e) =>
                    setCardStatusFilter(e.target.value as 'all' | CardActivationStatus)
                  }
                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                >
                  <option value="all">All Activation States</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {cardDirectory.map((item) => {
                const { card, status } = item;
                const uidValue =
                  uidDrafts[card.id] !== undefined ? uidDrafts[card.id] : (card.nfcUid ?? '');
                const noteValue =
                  cardNoteDrafts[card.id] !== undefined
                    ? cardNoteDrafts[card.id]
                    : (card.activationNotes ?? '');
                const isExpanded = expandedCardId === card.id;
                const hwName =
                  HARDWARE_CATALOG.find((h) => h.id === card.hardwareType)?.shortLabel ??
                  'Review Card';

                return (
                  <div
                    key={card.id}
                    className="p-4 sm:p-5 rounded-xl border border-zinc-200 bg-[#FAFAFA] space-y-4"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      {/* Card & Customer Data */}
                      <div className="lg:col-span-5 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase ${
                              status === 'Active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : status === 'Suspended'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {status}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-500">
                            tapwithdev.in/{card.slug}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-zinc-200 text-[10px] font-medium text-zinc-700">
                            {hwName}
                          </span>
                        </div>

                        <h3 className="font-display text-base font-semibold text-zinc-950">
                          {card.businessName}
                        </h3>
                        <p className="text-xs text-zinc-600">{card.category}</p>

                        <div className="pt-1.5 text-xs text-zinc-700 space-y-0.5">
                          <p>
                            <strong className="text-zinc-900">Customer:</strong> {item.customerName}{' '}
                            · <span className="text-zinc-500">{item.customerCity}</span>
                          </p>
                          <p className="font-mono text-[11px] text-zinc-600">
                            {item.customerPhone} · {item.customerEmail}
                          </p>
                          {item.cardOrders.length > 0 && (
                            <p className="text-[11px] text-zinc-500">
                              Orders: {item.cardOrders.map((o) => o.id).join(', ')}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Tap Telemetry */}
                      <div className="lg:col-span-3 p-3.5 rounded-lg bg-white border border-zinc-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-zinc-500 flex items-center gap-1">
                            <Wifi className="w-3.5 h-3.5 rotate-90 text-[#1D4ED8]" />
                            Total NFC Taps
                          </span>
                          <span className="font-mono text-xl font-bold text-zinc-950 tabular-nums">
                            {item.totalTaps}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-600">
                          {item.reviewTaps} review · {item.channelTaps} social/channel
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Reviews: {item.reviewsCount} ({item.avgRating.toFixed(1)}★)
                        </p>
                        <p className="text-[10px] font-mono text-zinc-400">
                          Last tap: {item.lastTappedAt ? formatShortDate(item.lastTappedAt) : 'Never'}
                        </p>
                      </div>

                      {/* Activation & NFC UID Controls */}
                      <div className="lg:col-span-4 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                              Physical NFC Chip UID
                            </label>
                            <input
                              type="text"
                              value={uidValue}
                              onChange={(e) =>
                                setUidDrafts((prev) => ({ ...prev, [card.id]: e.target.value }))
                              }
                              placeholder="04:A1:22:9F:3E:10:80"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-300 rounded-md"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={updatingCardId === card.id}
                            onClick={() =>
                              handleUpdateCard(card.id, {
                                nfcUid: uidValue,
                                activationNotes: noteValue,
                              })
                            }
                            className="mt-4 px-2.5 py-1.5 text-[11px] font-medium text-zinc-800 bg-white hover:bg-zinc-100 border border-zinc-300 rounded-md whitespace-nowrap"
                          >
                            Save UID
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {status !== 'Active' ? (
                            <button
                              type="button"
                              disabled={updatingCardId === card.id}
                              onClick={() =>
                                handleUpdateCard(card.id, {
                                  activationStatus: 'Active',
                                  nfcUid: uidValue,
                                })
                              }
                              className="flex-1 py-1.5 px-3 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md inline-flex items-center justify-center gap-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Activate Card
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingCardId === card.id}
                              onClick={() =>
                                handleUpdateCard(card.id, { activationStatus: 'Pending' })
                              }
                              className="flex-1 py-1.5 px-3 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md"
                            >
                              Set Pending
                            </button>
                          )}

                          {status !== 'Suspended' && (
                            <button
                              type="button"
                              disabled={updatingCardId === card.id}
                              onClick={() =>
                                handleUpdateCard(card.id, { activationStatus: 'Suspended' })
                              }
                              className="py-1.5 px-3 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
                            >
                              Suspend
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCardId(isExpanded ? null : card.id)
                            }
                            className="py-1.5 px-2.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md inline-flex items-center gap-1"
                          >
                            Details
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                        <div className="lg:col-span-6 space-y-2">
                          <p className="font-semibold text-zinc-900">
                            Top Tapped Channels & Recent Tap Events
                          </p>
                          {item.topChannels.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {item.topChannels.map(([ch, count]) => (
                                <span
                                  key={ch}
                                  className="px-2 py-0.5 rounded-full bg-white border border-zinc-200 font-mono text-[11px] text-zinc-700"
                                >
                                  {ch}: {count}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.recentTaps.length === 0 ? (
                            <p className="text-zinc-500">No NFC taps recorded yet for this card.</p>
                          ) : (
                            <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100 max-h-36 overflow-y-auto">
                              {item.recentTaps.map((t) => (
                                <div
                                  key={t.id}
                                  className="px-3 py-1.5 flex items-center justify-between text-[11px]"
                                >
                                  <span className="font-medium text-zinc-800 capitalize">
                                    {t.channel}
                                  </span>
                                  <span className="font-mono text-zinc-500">
                                    {new Date(t.timestamp).toLocaleString('en-IN')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-6 space-y-2">
                          <p className="font-semibold text-zinc-900">
                            Activation & Provisioning Notes
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Activated at:{' '}
                            {card.activatedAt
                              ? new Date(card.activatedAt).toLocaleString('en-IN')
                              : 'Not activated yet'}
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={noteValue}
                              onChange={(e) =>
                                setCardNoteDrafts((prev) => ({
                                  ...prev,
                                  [card.id]: e.target.value,
                                }))
                              }
                              placeholder="Internal encoding, courier, or customer notes..."
                              className="flex-1 px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                            />
                            <button
                              type="button"
                              disabled={updatingCardId === card.id}
                              onClick={() =>
                                handleUpdateCard(card.id, { activationNotes: noteValue })
                              }
                              className="px-3 py-1.5 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-md"
                            >
                              Save Note
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-950">
                Customer Card Orders ({filteredOrders.length})
              </h2>
              <p className="text-xs text-zinc-500">
                All submitted checkout details, hardware selections, payment state, and fulfillment status.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order, customer, phone..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#FAFAFA] border border-zinc-200 rounded-md w-56 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <select
                aria-label="Filter by order status"
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              >
                <option value="all">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="In Design">In Design</option>
                <option value="NFC Encoding">NFC Encoding</option>
                <option value="Dispatched">Dispatched</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <select
                aria-label="Filter by payment status"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as 'all' | OrderPaymentStatus)}
                className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              >
                <option value="all">All Payments</option>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2.5 pr-4 font-medium">Order</th>
                  <th className="py-2.5 pr-4 font-medium">Customer & Contact Details</th>
                  <th className="py-2.5 pr-4 font-medium">Hardware & Links</th>
                  <th className="py-2.5 pr-4 font-medium">Payment</th>
                  <th className="py-2.5 pr-4 font-medium">Fulfillment</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Total</th>
                  <th className="py-2.5 font-medium text-right">Issue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredOrders.map((ord) => {
                  const hwName =
                    HARDWARE_CATALOG.find((h) => h.id === ord.hardwareType)?.shortLabel ??
                    'Review Card';
                  return (
                    <tr key={ord.id} className="align-top hover:bg-zinc-50/70">
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <p className="font-mono font-semibold text-zinc-900">{ord.id}</p>
                        <p className="text-[11px] text-zinc-500">{formatShortDate(ord.createdAt)}</p>
                      </td>
                      <td className="py-3.5 pr-4 min-w-[220px]">
                        <p className="font-semibold text-zinc-950">{ord.businessName}</p>
                        <p className="text-zinc-700">
                          {ord.contactName} · {ord.shippingCity}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {ord.contactPhone} · {ord.contactEmail}
                        </p>
                        {ord.designNotes && (
                          <p className="mt-1 text-[11px] text-zinc-500 italic">
                            Note: {ord.designNotes}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <p className="font-medium text-zinc-900">
                          {hwName} × {ord.quantity}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {ord.pricing.extraLinksCount} extra links ·{' '}
                          {ord.premiumUpgrade ? 'Premium Care' : 'Standard'}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <select
                          aria-label={`Payment status for ${ord.id}`}
                          value={ord.paymentStatus ?? 'Pending'}
                          onChange={(e) =>
                            handleUpdateOrder(ord.id, {
                              paymentStatus: e.target.value as OrderPaymentStatus,
                            })
                          }
                          className={`px-2 py-1 rounded border text-[11px] font-medium ${
                            (ord.paymentStatus ?? 'Pending') === 'Paid'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : ord.paymentStatus === 'Refunded'
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Paid">Paid</option>
                          <option value="Refunded">Refunded</option>
                        </select>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <select
                          aria-label={`Fulfillment status for ${ord.id}`}
                          value={ord.status}
                          onChange={(e) =>
                            handleUpdateOrder(ord.id, { status: e.target.value as OrderStatus })
                          }
                          className="px-2 py-1 rounded border border-zinc-200 bg-white text-[11px] font-medium text-zinc-800"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="In Design">In Design</option>
                          <option value="NFC Encoding">NFC Encoding</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                        {formatInr(ord.pricing.totalInr)}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setIssueOrderId(ord.id);
                            setIssueTitle(`Order issue: ${ord.businessName} (${ord.id})`);
                            setActiveTab('issues');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:text-zinc-950 border border-zinc-200 rounded-md bg-[#FAFAFA]"
                        >
                          Flag Issue
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FINANCIAL MANAGEMENT */}
      {activeTab === 'finance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Cashflow & Hardware Revenue Breakdown */}
            <div className="lg:col-span-7 p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Cashflow & Hardware Revenue Summary
                </h2>
                <p className="text-xs text-zinc-500">
                  Real-time accounting computed from Supabase orders and ledger entries.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200">
                  <p className="text-zinc-500">Collected (Paid)</p>
                  <p className="mt-1 font-mono text-base font-semibold text-emerald-700">
                    {formatInr(stats.collectedRevenue)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200">
                  <p className="text-zinc-500">Pending Receivables</p>
                  <p className="mt-1 font-mono text-base font-semibold text-amber-700">
                    {formatInr(stats.pendingReceivables)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200">
                  <p className="text-zinc-500">Operating Expenses</p>
                  <p className="mt-1 font-mono text-base font-semibold text-red-700">
                    {formatInr(stats.totalExpenses)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200">
                  <p className="text-zinc-500">Extra Income</p>
                  <p className="mt-1 font-mono text-base font-semibold text-zinc-950">
                    {formatInr(stats.extraIncome)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200">
                  <p className="text-zinc-500">Refunded</p>
                  <p className="mt-1 font-mono text-base font-semibold text-zinc-700">
                    {formatInr(stats.refundedAmount)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-zinc-950 text-white">
                  <p className="text-zinc-400">Net Profit</p>
                  <p className="mt-1 font-mono text-base font-semibold">
                    {formatInr(stats.netProfit)}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                <p className="text-xs font-semibold text-zinc-900">Revenue by Hardware Kit</p>
                {stats.hardwareBreakdown.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between py-2 border-b border-zinc-100 last:border-none text-xs"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">{item.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {item.ordersCount} order(s) · {item.units} unit(s)
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-zinc-950 tabular-nums">
                      {formatInr(item.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Record Expense or Income Form */}
            <form
              onSubmit={handleAddFinance}
              className="lg:col-span-5 p-6 rounded-xl border border-zinc-200 bg-white space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Record Expense or Adjustment
                </h2>
                <p className="text-xs text-zinc-500">
                  Track NFC chip inventory, engraving, shipping, or manual income in Supabase.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Type</label>
                  <select
                    value={finType}
                    onChange={(e) => setFinType(e.target.value as 'expense' | 'income')}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="expense">Expense (-)</option>
                    <option value="income">Extra Income (+)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Amount (INR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={finAmount}
                    onChange={(e) => setFinAmount(e.target.value)}
                    placeholder="1500"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Category</label>
                  <select
                    value={finCategory}
                    onChange={(e) => setFinCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="Hardware & NFC Chips">Hardware & NFC Chips</option>
                    <option value="Printing & Engraving">Printing & Engraving</option>
                    <option value="Shipping & Courier">Shipping & Courier</option>
                    <option value="Marketing & Ads">Marketing & Ads</option>
                    <option value="Software & API">Software & API</option>
                    <option value="Custom Setup Fee">Custom Setup Fee</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Linked Order (Optional)
                  </label>
                  <select
                    value={finOrderId}
                    onChange={(e) => setFinOrderId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="">General / No Order</option>
                    {(overview?.orders ?? []).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.id} ({o.businessName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={finDesc}
                  onChange={(e) => setFinDesc(e.target.value)}
                  placeholder="e.g. NTAG424 blank card batch or courier dispatch"
                  className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingFin}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {savingFin ? 'Saving Entry...' : 'Save to Financial Ledger'}
              </button>
            </form>
          </div>

          {/* Financial Ledger Table */}
          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-950">
              Expense & Income Ledger ({overview?.financialEntries.length ?? 0})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 pr-4 font-medium">Type</th>
                    <th className="py-2 pr-4 font-medium">Category</th>
                    <th className="py-2 pr-4 font-medium">Description</th>
                    <th className="py-2 pr-4 font-medium">Order</th>
                    <th className="py-2 pr-4 font-medium text-right">Amount</th>
                    <th className="py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {(overview?.financialEntries ?? []).map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-3 pr-4 font-mono text-zinc-500 whitespace-nowrap">
                        {formatShortDate(entry.entryDate)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                            entry.entryType === 'income'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {entry.entryType}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-medium text-zinc-900 whitespace-nowrap">
                        {entry.category}
                      </td>
                      <td className="py-3 pr-4 text-zinc-700">{entry.description}</td>
                      <td className="py-3 pr-4 font-mono text-zinc-500 whitespace-nowrap">
                        {entry.orderId || '—'}
                      </td>
                      <td
                        className={`py-3 pr-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          entry.entryType === 'income' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {entry.entryType === 'income' ? '+' : '-'}
                        {formatInr(entry.amountInr)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteFinance(entry.id)}
                          aria-label="Delete financial entry"
                          className="p-1 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ISSUES & SYSTEM HEALTH */}
      {activeTab === 'issues' && (
        <div className="space-y-6">
          {/* Auto-Detected Operational Alerts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-zinc-200 bg-white space-y-1.5">
              <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                Database & AI Health
              </p>
              <p className="text-xs text-zinc-600">
                Supabase Postgres:{' '}
                <strong className="text-zinc-900">
                  {overview?.systemHealth.supabaseConnected ? 'Connected' : 'Fallback'}
                </strong>
              </p>
              <p className="text-xs text-zinc-600">
                Gemini AI Key:{' '}
                <strong className="text-zinc-900">
                  {overview?.systemHealth.geminiConfigured ? 'Configured' : 'Not Configured'}
                </strong>
              </p>
            </div>

            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-1.5">
              <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                <IndianRupee className="w-3.5 h-3.5" />
                Pending Payment Follow-ups ({stats.pendingPaymentOrders.length})
              </p>
              <p className="text-xs text-amber-800">
                {stats.pendingPaymentOrders.length === 0
                  ? 'All active orders are marked Paid.'
                  : stats.pendingPaymentOrders
                      .slice(0, 2)
                      .map((o) => `${o.id} (${o.businessName})`)
                      .join(', ')}
              </p>
            </div>

            <div className="p-4 rounded-xl border border-red-200 bg-red-50/50 space-y-1.5">
              <p className="text-xs font-semibold text-red-900 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Urgent Customer Reviews ({stats.flaggedReviews.length})
              </p>
              <p className="text-xs text-red-800">
                {stats.flaggedReviews.length === 0
                  ? 'No low-rating or high-urgency reviews.'
                  : stats.flaggedReviews
                      .slice(0, 2)
                      .map((r) => `${r.businessName}: ${r.rating}★`)
                      .join(' · ')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Log New Issue Form */}
            <form
              onSubmit={handleCreateIssue}
              className="lg:col-span-4 p-6 rounded-xl border border-zinc-200 bg-white space-y-4"
            >
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950">
                  Log New Operational Issue
                </h2>
                <p className="text-xs text-zinc-500">
                  Track hardware defects, print approvals, shipping delays, or payment disputes.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Issue Title</label>
                <input
                  type="text"
                  required
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="e.g. NFC encoding check or courier delay"
                  className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Category</label>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="Hardware / NFC">Hardware / NFC</option>
                    <option value="Print / Artwork">Print / Artwork</option>
                    <option value="Payment">Payment</option>
                    <option value="Shipping">Shipping</option>
                    <option value="Customer Review">Customer Review</option>
                    <option value="System">System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Severity</label>
                  <select
                    value={issueSeverity}
                    onChange={(e) => setIssueSeverity(e.target.value as IssueSeverity)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Linked Order (Optional)
                </label>
                <select
                  value={issueOrderId}
                  onChange={(e) => setIssueOrderId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                >
                  <option value="">General Issue</option>
                  {(overview?.orders ?? []).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id} ({o.businessName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder="Describe the issue and required action..."
                  className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingIssue}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {savingIssue ? 'Logging Issue...' : 'Log Issue in Supabase'}
              </button>
            </form>

            {/* Issues List */}
            <div className="lg:col-span-8 p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100">
                <h2 className="font-display text-base font-semibold text-zinc-950">
                  Issue Tracker ({filteredIssues.length})
                </h2>
                <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-100 border border-zinc-200">
                  {(['all', 'open', 'investigating', 'resolved'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setIssueFilter(st)}
                      className={`px-2.5 py-1 text-xs font-medium rounded capitalize ${
                        issueFilter === st ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredIssues.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  No issues match this filter.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredIssues.map((iss) => {
                    const noteValue =
                      resolutionDrafts[iss.id] !== undefined
                        ? resolutionDrafts[iss.id]
                        : iss.resolutionNote;
                    return (
                      <div
                        key={iss.id}
                        className="p-4 rounded-xl border border-zinc-200 bg-[#FAFAFA] space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                  iss.severity === 'critical' || iss.severity === 'high'
                                    ? 'bg-red-100 text-red-800'
                                    : iss.severity === 'medium'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-zinc-200 text-zinc-700'
                                }`}
                              >
                                {iss.severity}
                              </span>
                              <span className="text-[11px] font-medium text-zinc-600">
                                {iss.category}
                              </span>
                              {iss.orderId && (
                                <span className="text-[11px] font-mono text-zinc-500">
                                  · {iss.orderId}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 text-sm font-semibold text-zinc-950">{iss.title}</h3>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Status for ${iss.title}`}
                              value={iss.status}
                              onChange={(e) =>
                                handleUpdateIssue(iss.id, {
                                  status: e.target.value as IssueStatus,
                                })
                              }
                              className="px-2 py-1 text-[11px] font-medium rounded border border-zinc-200 bg-white"
                            >
                              <option value="open">Open</option>
                              <option value="investigating">Investigating</option>
                              <option value="resolved">Resolved</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteIssue(iss.id)}
                              aria-label="Delete issue"
                              className="p-1 text-zinc-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-zinc-600">{iss.description}</p>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setResolutionDrafts((prev) => ({
                                ...prev,
                                [iss.id]: e.target.value,
                              }))
                            }
                            placeholder="Add resolution or follow-up note..."
                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateIssue(iss.id, { resolutionNote: noteValue })
                            }
                            className="px-3 py-1.5 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-md"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
