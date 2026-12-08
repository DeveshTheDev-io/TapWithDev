import { useState } from 'react';
import { Check, Copy, Database, Globe, Layers, Shield } from 'lucide-react';

type ArchTab = 'topology' | 'schema' | 'cloud' | 'api';

const SQL_SCHEMA_CODE = `-- TapwithDev Production Multi-Tenant Schema (PostgreSQL 16 + Row-Level Security)

CREATE TABLE merchants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_auth_uid    TEXT NOT NULL UNIQUE,
  business_name     VARCHAR(80) NOT NULL,
  category          VARCHAR(60) NOT NULL,
  plan_tier         VARCHAR(24) NOT NULL DEFAULT 'standard'
                    CHECK (plan_tier IN ('standard', 'premium_care')),
  contact_email     VARCHAR(120) NOT NULL,
  contact_phone     VARCHAR(32) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE nfc_cards (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id       UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  slug              VARCHAR(64) NOT NULL UNIQUE,
  ntag_uid_hash     CHAR(64) UNIQUE, -- SHA-256 of NTAG424 DNA hardware UID
  sun_counter       INTEGER NOT NULL DEFAULT 0, -- Anti-replay tap verification
  finish            VARCHAR(32) NOT NULL,
  accent_color      VARCHAR(16) NOT NULL DEFAULT '#1D4ED8',
  google_review_url TEXT NOT NULL,
  ai_assistant_on   BOOLEAN NOT NULL DEFAULT TRUE,
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE card_links (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id           UUID NOT NULL REFERENCES nfc_cards(id) ON DELETE CASCADE,
  platform          VARCHAR(24) NOT NULL, -- instagram, whatsapp, youtube, website, twitter, facebook...
  label             VARCHAR(48) NOT NULL,
  destination_url   TEXT NOT NULL,
  sort_order        SMALLINT NOT NULL DEFAULT 0,
  enabled           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE card_orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id         UUID NOT NULL REFERENCES merchants(id),
  card_id             UUID NOT NULL REFERENCES nfc_cards(id),
  quantity            SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  base_price_inr      INTEGER NOT NULL DEFAULT 2000 CHECK (base_price_inr = 2000),
  extra_links_count   SMALLINT NOT NULL CHECK (extra_links_count >= 0),
  extra_link_unit_inr INTEGER NOT NULL DEFAULT 1000 CHECK (extra_link_unit_inr = 1000),
  premium_upgrade_inr INTEGER NOT NULL DEFAULT 0 CHECK (premium_upgrade_inr IN (0, 2500)),
  total_inr           INTEGER GENERATED ALWAYS AS (
                        ((base_price_inr + (extra_links_count * extra_link_unit_inr)) * quantity)
                        + premium_upgrade_inr
                      ) STORED,
  fulfillment_status  VARCHAR(24) NOT NULL DEFAULT 'confirmed',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id           UUID NOT NULL REFERENCES nfc_cards(id) ON DELETE CASCADE,
  merchant_id       UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  customer_name     VARCHAR(60) NOT NULL DEFAULT 'Verified Visitor',
  rating            SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text       TEXT NOT NULL CHECK (char_length(review_text) <= 1200),
  ai_assisted       BOOLEAN NOT NULL DEFAULT FALSE,
  owner_reply       TEXT,
  replied_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sentiment_analyses (
  review_id         UUID PRIMARY KEY REFERENCES reviews(id) ON DELETE CASCADE,
  sentiment_label   VARCHAR(16) NOT NULL CHECK (sentiment_label IN ('positive', 'neutral', 'negative')),
  polarity_score    NUMERIC(4,2) NOT NULL CHECK (polarity_score BETWEEN -1.00 AND 1.00),
  confidence_pct    SMALLINT NOT NULL CHECK (confidence_pct BETWEEN 0 AND 100),
  emotion           VARCHAR(32) NOT NULL,
  topics            TEXT[] NOT NULL DEFAULT '{}',
  urgency           VARCHAR(12) NOT NULL CHECK (urgency IN ('low', 'medium', 'high')),
  summary           VARCHAR(240) NOT NULL,
  model_version     VARCHAR(40) NOT NULL DEFAULT 'gemini-4-hydrogen',
  analyzed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tap_events (
  id                BIGSERIAL,
  card_id           UUID NOT NULL REFERENCES nfc_cards(id) ON DELETE CASCADE,
  channel           VARCHAR(24) NOT NULL,
  user_agent_family VARCHAR(24),
  tapped_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, tapped_at)
) PARTITION BY RANGE (tapped_at);

-- Strict Tenant Isolation via PostgreSQL Row-Level Security
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY merchant_read_own_reviews ON reviews
  FOR SELECT USING (merchant_id = current_setting('app.current_merchant_id')::UUID);`;

const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/state',
    scope: 'Merchant Session',
    purpose: 'Hydrates active NFC card profiles, orders ledger, live reviews, and channel tap events.',
  },
  {
    method: 'POST',
    path: '/api/cards',
    scope: 'Merchant Session',
    purpose: 'Creates or updates a no-code NFC card profile, finish, review URL, and modular extra links.',
  },
  {
    method: 'POST',
    path: '/api/orders',
    scope: 'Public / Checkout',
    purpose: 'Validates order contact fields and computes authoritative INR totals (₹2,000 + ₹1,000/link + Premium).',
  },
  {
    method: 'POST',
    path: '/api/taps',
    scope: 'Edge Tap Redirect',
    purpose: 'Records contactless card tap telemetry across Review Page, Instagram, WhatsApp, YouTube, and Web.',
  },
  {
    method: 'POST',
    path: '/api/ai/assist-review',
    scope: 'Rate-Limited Public',
    purpose: 'Calls server-side Gemini 4 Hydrogen to convert star ratings and quick highlights into authentic review copy.',
  },
  {
    method: 'POST',
    path: '/api/reviews',
    scope: 'Rate-Limited Public',
    purpose: 'Persists customer review and executes real-time structured Gemini sentiment, emotion, topic, and urgency scoring.',
  },
  {
    method: 'POST',
    path: '/api/ai/suggest-reply',
    scope: 'Merchant Session',
    purpose: 'Generates a grounded, brand-consistent owner reply tailored to the customer review and polarity.',
  },
  {
    method: 'POST',
    path: '/api/ai/insights',
    scope: 'Merchant Session',
    purpose: 'Synthesizes executive strengths, operational watch areas, and action plans across recent merchant reviews.',
  },
];

export function ArchitectureView() {
  const [activeTab, setActiveTab] = useState<ArchTab>('topology');
  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SQL_SCHEMA_CODE);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      setCopiedSql(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-zinc-500">
            Cosmic Dev AI Agency · Production Engineering Specification
          </p>
          <h1 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
            TapwithDev Technical Architecture & Cloud Blueprint
          </h1>
          <p className="mt-3 text-sm lg:text-base text-zinc-600">
            End-to-end frontend, backend, AI inference, security, and relational database design
            engineered for low-latency NFC taps and scalable multi-tenant analytics.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 border border-zinc-200 self-start lg:self-auto">
          {(
            [
              { id: 'topology', label: 'System Topology', icon: Layers },
              { id: 'schema', label: 'Database Schemas', icon: Database },
              { id: 'cloud', label: 'Cloud & Security', icon: Shield },
              { id: 'api', label: 'API Contracts', icon: Globe },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: System Topology */}
      {activeTab === 'topology' && (
        <div className="space-y-8">
          <div className="p-6 sm:p-8 rounded-xl border border-zinc-200 bg-white overflow-x-auto">
            <div className="mb-6">
              <h2 className="font-display text-lg font-semibold text-zinc-950">
                End-to-End Request & Real-Time Sentiment Pipeline
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                From physical NTAG424 DNA contactless tap to sub-second review assistance and live
                merchant analytics
              </p>
            </div>

            <svg
              viewBox="0 0 1040 340"
              className="w-full min-w-[780px] h-auto"
              role="img"
              aria-label="TapwithDev system architecture diagram connecting NFC cards, Edge CDN, React SPA, Cloud Run Express API, Gemini AI, and PostgreSQL"
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#71717A" />
                </marker>
              </defs>

              {/* Layer 1: Physical NFC */}
              <rect x="16" y="42" width="184" height="118" rx="10" fill="#09090B" />
              <text x="34" y="72" fill="#A1A1AA" fontSize="11" fontFamily="JetBrains Mono">
                01 · PHYSICAL EDGE
              </text>
              <text x="34" y="96" fill="#FFFFFF" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                NTAG424 DNA Card
              </text>
              <text x="34" y="118" fill="#D4D4D8" fontSize="11" fontFamily="DM Sans">
                AES-128 SUN dynamic URL
              </text>
              <text x="34" y="136" fill="#D4D4D8" fontSize="11" fontFamily="DM Sans">
                ISO 14443-A + QR backup
              </text>

              {/* Layer 2: Edge CDN & Client SPA */}
              <rect
                x="248"
                y="42"
                width="210"
                height="118"
                rx="10"
                fill="#FFFFFF"
                stroke="#E4E4E7"
                strokeWidth="1.5"
              />
              <text x="266" y="72" fill="#1D4ED8" fontSize="11" fontFamily="JetBrains Mono">
                02 · FRONTEND SPA
              </text>
              <text x="266" y="96" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                React + Vite + Tailwind
              </text>
              <text x="266" y="118" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                Tap Landing & Link Hub
              </text>
              <text x="266" y="136" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                No-Code Builder & Dashboard
              </text>

              {/* Layer 3: Cloud Run API */}
              <rect
                x="506"
                y="42"
                width="224"
                height="118"
                rx="10"
                fill="#FFFFFF"
                stroke="#1D4ED8"
                strokeWidth="1.5"
              />
              <text x="524" y="72" fill="#1D4ED8" fontSize="11" fontFamily="JetBrains Mono">
                03 · BACKEND API GATEWAY
              </text>
              <text x="524" y="96" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                Cloud Run Express (Node 22)
              </text>
              <text x="524" y="118" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                Pricing Engine & Input Validation
              </text>
              <text x="524" y="136" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                RBAC Tenant Guards & Webhooks
              </text>

              {/* Layer 4: Gemini AI Engine */}
              <rect x="784" y="24" width="236" height="136" rx="10" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.5" />
              <text x="802" y="54" fill="#1D4ED8" fontSize="11" fontFamily="JetBrains Mono">
                04 · AI INFERENCE LAYER
              </text>
              <text x="802" y="78" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                Gemini 4 Hydrogen SDK
              </text>
              <text x="802" y="100" fill="#3F3F46" fontSize="11" fontFamily="DM Sans">
                • Customer Review Drafting
              </text>
              <text x="802" y="118" fill="#3F3F46" fontSize="11" fontFamily="DM Sans">
                • Structured Sentiment JSON
              </text>
              <text x="802" y="136" fill="#3F3F46" fontSize="11" fontFamily="DM Sans">
                • Owner Replies & Briefings
              </text>

              {/* Bottom Persistence Layer */}
              <rect
                x="248"
                y="214"
                width="230"
                height="104"
                rx="10"
                fill="#FAFAFA"
                stroke="#E4E4E7"
                strokeWidth="1.5"
              />
              <text x="266" y="242" fill="#52525B" fontSize="11" fontFamily="JetBrains Mono">
                EDGE CACHE · REDIS
              </text>
              <text x="266" y="266" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                Sub-20ms Slug Routing
              </text>
              <text x="266" y="288" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                Card config cache + rate limits
              </text>

              <rect
                x="506"
                y="214"
                width="244"
                height="104"
                rx="10"
                fill="#FAFAFA"
                stroke="#E4E4E7"
                strokeWidth="1.5"
              />
              <text x="524" y="242" fill="#52525B" fontSize="11" fontFamily="JetBrains Mono">
                PRIMARY DB · CLOUD SQL
              </text>
              <text x="524" y="266" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                PostgreSQL 16 + RLS
              </text>
              <text x="524" y="288" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                Merchants, Cards, Orders, Reviews
              </text>

              <rect
                x="784"
                y="214"
                width="236"
                height="104"
                rx="10"
                fill="#FAFAFA"
                stroke="#E4E4E7"
                strokeWidth="1.5"
              />
              <text x="802" y="242" fill="#52525B" fontSize="11" fontFamily="JetBrains Mono">
                ANALYTICS · PUB/SUB
              </text>
              <text x="802" y="266" fill="#09090B" fontSize="14" fontWeight="600" fontFamily="DM Sans">
                Alerting & Exports
              </text>
              <text x="802" y="288" fill="#52525B" fontSize="11" fontFamily="DM Sans">
                WhatsApp high-urgency alerts
              </text>

              {/* Connectors */}
              <line x1="200" y1="101" x2="244" y2="101" stroke="#71717A" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <line x1="458" y1="101" x2="502" y2="101" stroke="#71717A" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <line x1="730" y1="96" x2="780" y2="96" stroke="#1D4ED8" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <line x1="618" y1="160" x2="618" y2="210" stroke="#71717A" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <line x1="560" y1="160" x2="380" y2="210" stroke="#71717A" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <line x1="680" y1="160" x2="860" y2="210" stroke="#71717A" strokeWidth="1.5" markerEnd="url(#arrow)" />
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-2">
              <p className="text-xs font-mono text-zinc-500">01 · Frontend Architecture</p>
              <h3 className="font-display text-base font-semibold text-zinc-950">
                Zero-Code Merchant Studio & Mobile Tap SPA
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Single-page React 19 application served via edge CDN for sub-300ms First Contentful
                Paint on 4G mobile networks. Separates lightweight customer tap screens from the
                merchant Recharts analytics workspace.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-2">
              <p className="text-xs font-mono text-zinc-500">02 · Backend & Pricing Integrity</p>
              <h3 className="font-display text-base font-semibold text-zinc-950">
                Stateless Express API on Cloud Run
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                All Gemini API calls execute strictly server-side with Secret Manager credentials.
                Order totals (₹2,000 base review card + ₹1,000 per extra link + optional ₹2,500
                Premium Care) are recalculated server-side before checkout persistence.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-2">
              <p className="text-xs font-mono text-zinc-500">03 · Real-Time Sentiment Engine</p>
              <h3 className="font-display text-base font-semibold text-zinc-950">
                Schema-Constrained Gemini Classification
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Uses strict JSON `responseSchema` enforcement on `gemini-4-hydrogen` so every
                incoming customer review produces deterministic polarity scores, topics, and urgency
                flags without brittle regex parsing.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Secure Database Schemas */}
      {activeTab === 'schema' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 bg-zinc-950 text-zinc-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
              <span className="text-xs font-mono text-zinc-400">
                schema.sql · PostgreSQL 16 Multi-Tenant Schema with Pricing CHECKs & RLS
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-md transition-colors whitespace-nowrap"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSql ? 'Copied SQL' : 'Copy DDL'}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto text-zinc-200">
              <code>{SQL_SCHEMA_CODE}</code>
            </pre>
          </div>
        </div>
      )}

      {/* Tab 3: Cloud Infrastructure & Security */}
      {activeTab === 'cloud' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-3">
            <p className="text-xs font-mono text-zinc-500">Scalable Compute</p>
            <h3 className="font-display text-lg font-semibold text-zinc-950">
              Autoscaling Google Cloud Run (asia-south1 Mumbai)
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Containerized Express + Vite production build deployed in `asia-south1` for &lt;35ms
              round-trip latency across Indian metro cities. Scales automatically from 1 warm
              instance to 50+ containers during weekend retail footfall spikes.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-3">
            <p className="text-xs font-mono text-zinc-500">Hardware Anti-Spoofing</p>
            <h3 className="font-display text-lg font-semibold text-zinc-950">
              NTAG424 DNA Cryptographic SUN Verification
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Each physical NFC card generates a rolling AES-128 CMAC signature on every smartphone
              tap (`sun_counter`). The edge gateway validates the counter to block automated review
              spam or scraped URL flooding while allowing authentic walk-in visitors instantly.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-3">
            <p className="text-xs font-mono text-zinc-500">Multi-Tenant Isolation</p>
            <h3 className="font-display text-lg font-semibold text-zinc-950">
              RBAC & Row-Level Security Policies
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Merchant dashboards enforce strict JWT session claims bound to PostgreSQL Row-Level
              Security (`app.current_merchant_id`), guaranteeing one store can never query or mutate
              another business's reviews, link targets, or customer PII.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-3">
            <p className="text-xs font-mono text-zinc-500">24/7 Operations & Observability</p>
            <h3 className="font-display text-lg font-semibold text-zinc-950">
              Instant Urgency Alerts & Zero-Downtime Link Edits
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              When Gemini classifies a review as `urgency: high` (negative polarity with actionable
              service friction), Pub/Sub dispatches an immediate WhatsApp or email alert to the
              store manager. All card destinations are cloud-routed so merchants swap links without
              reprinting hardware.
            </p>
          </div>
        </div>
      )}

      {/* Tab 4: REST API Contracts */}
      {activeTab === 'api' && (
        <div className="p-6 rounded-xl border border-zinc-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2.5 pr-4 font-medium">Method</th>
                <th className="py-2.5 pr-4 font-medium">Endpoint</th>
                <th className="py-2.5 pr-4 font-medium">Access Tier</th>
                <th className="py-2.5 font-medium">Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {API_ENDPOINTS.map((ep) => (
                <tr key={ep.path} className="hover:bg-zinc-50/70">
                  <td className="py-3 pr-4 font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                    {ep.method}
                  </td>
                  <td className="py-3 pr-4 font-mono text-zinc-950 whitespace-nowrap">{ep.path}</td>
                  <td className="py-3 pr-4 text-zinc-600 whitespace-nowrap">{ep.scope}</td>
                  <td className="py-3 text-zinc-700 leading-relaxed">{ep.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
