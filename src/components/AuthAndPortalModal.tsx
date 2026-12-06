import { useEffect, useRef, useState } from 'react';
import {
  Boxes,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Route,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { CORRIDOR_MONTHLY_VOLUME } from '../data/mockCommerce';
import {
  PortalMessage,
  PortalRole,
  Product,
  RfqRecord,
  ShipmentRecord,
} from '../types/commerce';
import {
  resolveTrackingStage,
  ShipmentTrackingView,
} from './ShipmentTrackingView';
import {
  clampInteger,
  sanitizeMultiline,
  sanitizeSingleLine,
} from '../utils/validation';

interface AuthAndPortalModalProps {
  portalOpen: boolean;
  signedInRole: PortalRole | null;
  userEmail: string;
  userCompany?: string;
  products: Product[];
  shipments: ShipmentRecord[];
  rfqs: RfqRecord[];
  messages: PortalMessage[];
  onClosePortal: () => void;
  onSwitchRole: (role: PortalRole) => void;
  onSignOut: () => void;
  onCreateProduct: (product: Product) => void;
  onCreateRfq: (rfq: RfqRecord) => void;
  onSendMessage: (msg: PortalMessage) => void;
  onNotify: (message: string) => void;
}

type PortalTab =
  | 'overview'
  | 'tracking'
  | 'catalog'
  | 'rfqs'
  | 'shipments'
  | 'messages'
  | 'profile';

const ROLE_META: Record<
  PortalRole,
  { label: string; badge: string; headline: string; desc: string }
> = {
  customer: {
    label: 'Enterprise Buyer',
    badge: 'Buyer Workspace',
    headline: 'Direct Factory Procurement',
    desc: 'Track landed quotes, release escrow inspections, and monitor port-to-door shipments.',
  },
  wholesaler: {
    label: 'Regional Wholesaler',
    badge: 'Wholesaler Hub',
    headline: 'Bulk Allocation & Bonded Stock',
    desc: 'Reserve factory production slots, split container loads, and distribute regional inventory.',
  },
  supplier: {
    label: 'Verified Manufacturer',
    badge: 'Supplier Plant',
    headline: 'OEM Production & Tender Desk',
    desc: 'Publish verified SKUs to the global marketplace, quote open buyer RFQs, and dispatch containers.',
  },
};

export function AuthAndPortalModal({
  portalOpen,
  signedInRole,
  userEmail,
  userCompany,
  products,
  shipments,
  rfqs,
  messages,
  onClosePortal,
  onSwitchRole,
  onSignOut,
  onCreateProduct,
  onCreateRfq,
  onSendMessage,
  onNotify,
}: AuthAndPortalModalProps) {
  const [tab, setTab] = useState<PortalTab>('overview');
  const [focusedShipmentId, setFocusedShipmentId] = useState<string | null>(null);
  const portalChartRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (signedInRole !== 'customer' && tab === 'tracking') {
      setTab('overview');
    }
  }, [signedInRole, tab]);

  useEffect(() => {
    if (!portalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClosePortal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portalOpen, onClosePortal]);

  // New SKU form
  const [skuName, setSkuName] = useState('');
  const [skuCategory, setSkuCategory] = useState<Product['category']>('Industrial');
  const [skuOrigin, setSkuOrigin] = useState('');
  const [skuPrice, setSkuPrice] = useState('');
  const [skuMoq, setSkuMoq] = useState('');

  // New RFQ form
  const [rfqTitle, setRfqTitle] = useState('');
  const [rfqQty, setRfqQty] = useState('');
  const [rfqTarget, setRfqTarget] = useState('');
  const [rfqDest, setRfqDest] = useState('');

  // New Message form
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');

  useEffect(() => {
    if (!portalOpen || tab !== 'overview') return;
    const canvas = portalChartRef.current;
    if (!canvas) return;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const accent =
        signedInRole === 'wholesaler'
          ? '#d4a84f'
          : signedInRole === 'supplier'
            ? '#43b58a'
            : '#4f8cff';

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = (h / 5) * i;
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(w - 20, y);
        ctx.stroke();
      }

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      CORRIDOR_MONTHLY_VOLUME.forEach((pt, idx) => {
        const x = 40 + (idx / (CORRIDOR_MONTHLY_VOLUME.length - 1)) * (w - 80);
        const total = pt.ocean + pt.air + pt.land;
        const y = h - 30 - (total / 180) * (h - 60);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.font = '11px "IBM Plex Mono", monospace';
      CORRIDOR_MONTHLY_VOLUME.forEach((pt, idx) => {
        const x = 40 + (idx / (CORRIDOR_MONTHLY_VOLUME.length - 1)) * (w - 80);
        const total = pt.ocean + pt.air + pt.land;
        const y = h - 30 - (total / 180) * (h - 60);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a3b1b5';
        ctx.textAlign = 'center';
        ctx.fillText(pt.label, x, h - 10);
      });
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [portalOpen, tab, signedInRole]);

  const handleAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = sanitizeSingleLine(skuName, 120);
    const safeOrigin = sanitizeSingleLine(skuOrigin, 80);
    if (!safeName || !safeOrigin || !skuPrice || !skuMoq) return;

    const item: Product = {
      id: `kx-${Date.now()}`,
      sku: `KX-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: safeName,
      category: skuCategory,
      supplier: ROLE_META[signedInRole || 'supplier'].label,
      origin: safeOrigin,
      unitPrice: clampInteger(skuPrice, 1, 10000000, 1),
      moq: clampInteger(skuMoq, 1, 1000000, 1),
      unit: 'unit',
      leadTimeDays: 14,
      stockUnits: 1200,
      incoterm: 'FOB',
      visualCode: skuCategory.slice(0, 3).toUpperCase() + '-01',
    };
    onCreateProduct(item);
    setSkuName('');
    setSkuOrigin('');
    setSkuPrice('');
    setSkuMoq('');
  };

  const handleAddRfq = (e: React.FormEvent) => {
    e.preventDefault();
    const safeTitle = sanitizeSingleLine(rfqTitle, 140);
    const safeQty = sanitizeSingleLine(rfqQty, 60);
    const safeDest = sanitizeSingleLine(rfqDest, 120);
    if (!safeTitle || !safeQty || !safeDest) return;

    const created: RfqRecord = {
      id: `RFQ-${Math.floor(4100 + Math.random() * 800)}`,
      title: safeTitle,
      buyer: userEmail ? userEmail.split('@')[0] : ROLE_META[signedInRole || 'customer'].label,
      category: 'Industrial',
      quantity: safeQty,
      targetPriceUsd: rfqTarget ? clampInteger(rfqTarget, 0, 100000000, 0) : 0,
      destination: safeDest,
      status: 'Open',
      createdAt: 'Just now',
    };
    onCreateRfq(created);
    setRfqTitle('');
    setRfqQty('');
    setRfqTarget('');
    setRfqDest('');
  };

  const handlePostMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const safeSubject = sanitizeSingleLine(msgSubject, 140);
    const safeBody = sanitizeMultiline(msgBody, 1200);
    if (!safeSubject || !safeBody) return;

    onSendMessage({
      id: `msg-${Date.now()}`,
      sender: userEmail || ROLE_META[signedInRole || 'customer'].label,
      roleLabel: ROLE_META[signedInRole || 'customer'].label,
      subject: safeSubject,
      body: safeBody,
      timestamp: 'Just now',
    });
    setMsgSubject('');
    setMsgBody('');
  };

  return (
    <>
      {portalOpen && signedInRole && (
        <div
          id="portalModal"
          className={`modal portal-role-${signedInRole}`}
          role="dialog"
          aria-modal="true"
          aria-label="KUNTIX Trade Portal"
        >
          <div className="modalbox">
            <div className="modalhead flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="eyebrow">{ROLE_META[signedInRole].badge}</div>
                <h2 className="text-xl sm:text-2xl font-bold mt-1">
                  {ROLE_META[signedInRole].headline}
                </h2>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                <select
                  value={signedInRole}
                  onChange={(e) => onSwitchRole(e.target.value as PortalRole)}
                  className="flex-1 sm:flex-none min-h-[44px] px-3 py-2 border border-black/20 bg-white font-mono-num text-xs"
                  aria-label="Switch portal role"
                >
                  <option value="customer">Role: Enterprise Buyer</option>
                  <option value="wholesaler">Role: Regional Wholesaler</option>
                  <option value="supplier">Role: Verified Manufacturer</option>
                </select>
                <button
                  type="button"
                  className="close shrink-0 min-w-[44px] min-h-[44px]"
                  onClick={onClosePortal}
                  aria-label="Close Trade Portal"
                >
                  <X size={26} />
                </button>
              </div>
            </div>

            <div className="portal-pro">
              <aside>
                <div className="portal-brand">
                  <b>KUNTIX PORTAL</b>
                  <small>{ROLE_META[signedInRole].label}</small>
                </div>

                {(signedInRole === 'customer'
                  ? ([
                      { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
                      { id: 'tracking', label: 'Shipment Tracking', Icon: Route },
                      { id: 'catalog', label: 'Catalog & Stock', Icon: Boxes },
                      { id: 'rfqs', label: 'RFQ Tenders', Icon: FileText },
                      { id: 'shipments', label: 'Shipments', Icon: Truck },
                      { id: 'messages', label: 'Trade Desk', Icon: MessageSquare },
                      { id: 'profile', label: 'Verification', Icon: ShieldCheck },
                    ] as const)
                  : ([
                      { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
                      { id: 'catalog', label: 'Catalog & Stock', Icon: Boxes },
                      { id: 'rfqs', label: 'RFQ Tenders', Icon: FileText },
                      { id: 'shipments', label: 'Shipments', Icon: Truck },
                      { id: 'messages', label: 'Trade Desk', Icon: MessageSquare },
                      { id: 'profile', label: 'Verification', Icon: ShieldCheck },
                    ] as const)
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={tab === id ? 'active' : ''}
                    onClick={() => setTab(id)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}

                <button
                  type="button"
                  className="mt-auto portal-signout"
                  onClick={onSignOut}
                >
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </aside>

              <main className="portal-view">
                {tab === 'overview' && (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <div className="eyebrow">
                          Command Summary
                        </div>
                        <h3 className="text-xl font-bold mt-1 text-neutral-900">
                          Operational Overview
                        </h3>
                        <p className="text-sm text-neutral-700 mt-1">
                          {ROLE_META[signedInRole].desc}
                        </p>
                      </div>
                      {signedInRole === 'customer' && (
                        <button
                          type="button"
                          onClick={() => setTab('tracking')}
                          className="btn dark flex items-center gap-2"
                        >
                          <Route size={15} />
                          <span>Track Active Shipments</span>
                        </button>
                      )}
                    </div>

                    <div className="portal-cards">
                      <div className="portal-card">
                        <small>ACTIVE SHIPMENTS</small>
                        <strong>{shipments.length}</strong>
                      </div>
                      <div className="portal-card">
                        <small>OPEN / QUOTED RFQS</small>
                        <strong>{rfqs.length}</strong>
                      </div>
                      <div className="portal-card">
                        <small>VERIFIED SKUS</small>
                        <strong>{products.length}</strong>
                      </div>
                      <div className="portal-card">
                        <small>ESCROW SLA</small>
                        <strong>100%</strong>
                      </div>
                    </div>

                    <div className="bg-[#0e171b] p-4 border border-[#2a3b43] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] mt-5">
                      <div className="font-mono-num text-[11px] text-neutral-300 mb-2">
                        MONTHLY MULTIMODAL VOLUME TREND
                      </div>
                      <canvas ref={portalChartRef} className="w-full h-[220px] block" />
                    </div>
                  </>
                )}

                {tab === 'tracking' && signedInRole === 'customer' && (
                  <ShipmentTrackingView
                    shipments={shipments}
                    focusedShipmentId={focusedShipmentId}
                    onContactDesk={(shipmentId) => {
                      setMsgSubject(`Customs & Tracking Inquiry · ${shipmentId}`);
                      setTab('messages');
                    }}
                    onNotify={onNotify}
                  />
                )}

                {tab === 'catalog' && (
                  <>
                    <div className="eyebrow">
                      Inventory &amp; Marketplace SKUs
                    </div>
                    <h3 className="text-xl font-bold mt-1 text-neutral-900">Catalog Allocation</h3>

                    <form
                      onSubmit={handleAddSku}
                      className="portal-surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-4 my-5 items-end"
                    >
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="sku-name"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          SKU Name
                        </label>
                        <input
                          id="sku-name"
                          type="text"
                          required
                          maxLength={120}
                          value={skuName}
                          onChange={(e) => setSkuName(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sku-category"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Category
                        </label>
                        <select
                          id="sku-category"
                          value={skuCategory}
                          onChange={(e) => setSkuCategory(e.target.value as Product['category'])}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        >
                          <option value="Industrial">Industrial</option>
                          <option value="Energy">Energy</option>
                          <option value="Electronics">Electronics</option>
                          <option value="Logistics">Logistics</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="sku-origin"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Origin Port
                        </label>
                        <input
                          id="sku-origin"
                          type="text"
                          required
                          maxLength={80}
                          value={skuOrigin}
                          onChange={(e) => setSkuOrigin(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sku-price"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Price (USD) / MOQ
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            id="sku-price"
                            type="number"
                            required
                            min={1}
                            max={10000000}
                            value={skuPrice}
                            onChange={(e) => setSkuPrice(e.target.value)}
                            aria-label="Unit Price USD"
                            className="w-full min-h-[44px] px-2.5 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                          />
                          <input
                            type="number"
                            required
                            min={1}
                            max={1000000}
                            value={skuMoq}
                            onChange={(e) => setSkuMoq(e.target.value)}
                            aria-label="Minimum Order Quantity"
                            className="w-full min-h-[44px] px-2.5 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn dark flex items-center justify-center gap-1">
                        <Plus size={15} /> Publish SKU
                      </button>
                    </form>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {products.map((p) => (
                        <article
                          key={p.id}
                          className="portal-surface-card p-4 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <small className="font-mono-num text-[11px] text-neutral-600 block">
                              {p.sku} · {p.origin}
                            </small>
                            <b className="block text-sm font-bold text-neutral-900 mt-1">{p.name}</b>
                          </div>
                          <div className="pt-2.5 border-t border-black/10 flex items-baseline justify-between gap-2">
                            <strong className="font-mono-num text-sm text-[#c94e12]">
                              ${p.unitPrice.toLocaleString()} / {p.unit}
                            </strong>
                            <span className="font-mono-num text-xs text-neutral-700">
                              Stock: {p.stockUnits.toLocaleString()} · MOQ {p.moq}
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}

                {tab === 'rfqs' && (
                  <>
                    <div className="eyebrow">
                      Request For Quotation
                    </div>
                    <h3 className="text-xl font-bold mt-1 text-neutral-900">Active RFQ Tenders</h3>

                    <form
                      onSubmit={handleAddRfq}
                      className="portal-surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 my-5 items-end"
                    >
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="rfq-title"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Specification Title
                        </label>
                        <input
                          id="rfq-title"
                          type="text"
                          required
                          maxLength={140}
                          value={rfqTitle}
                          onChange={(e) => setRfqTitle(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="rfq-qty"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Quantity
                        </label>
                        <input
                          id="rfq-qty"
                          type="text"
                          required
                          maxLength={60}
                          value={rfqQty}
                          onChange={(e) => setRfqQty(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="rfq-dest"
                          className="block text-xs font-mono-num font-semibold text-neutral-700 mb-1"
                        >
                          Destination Port
                        </label>
                        <input
                          id="rfq-dest"
                          type="text"
                          required
                          maxLength={120}
                          value={rfqDest}
                          onChange={(e) => setRfqDest(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="rfq-target"
                          className="block text-xs font-mono-num font-semibold text-neutral-700"
                        >
                          Target Budget (USD)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="rfq-target"
                            type="number"
                            min={0}
                            max={100000000}
                            value={rfqTarget}
                            onChange={(e) => setRfqTarget(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                          />
                          <button type="submit" className="btn orange shrink-0">
                            Submit
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="space-y-3">
                      {rfqs.map((r) => (
                        <div
                          key={r.id}
                          className="portal-surface-card p-4 flex flex-wrap items-center justify-between gap-4"
                        >
                          <div>
                            <small className="font-mono-num text-xs text-neutral-600">
                              {r.id} · {r.createdAt}
                            </small>
                            <h4 className="font-bold text-base text-neutral-900 mt-0.5">
                              {r.title}
                            </h4>
                            <p className="text-xs text-neutral-700 mt-1">
                              {r.buyer} · {r.quantity} · {r.destination}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <b className="font-mono-num text-sm text-neutral-900">
                              {r.targetPriceUsd > 0
                                ? `$${r.targetPriceUsd.toLocaleString()}`
                                : 'Quote Pending'}
                            </b>
                            <span className="font-mono-num text-xs font-semibold text-[#c94e12]">
                              {r.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {tab === 'shipments' && (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <div className="eyebrow">
                          Multimodal Tracking
                        </div>
                        <h3 className="text-xl font-bold mt-1 text-neutral-900">
                          Active Container &amp; Freight Manifests
                        </h3>
                      </div>
                      {signedInRole === 'customer' && (
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedShipmentId(null);
                            setTab('tracking');
                          }}
                          className="btn dark flex items-center gap-2"
                        >
                          <Route size={15} />
                          <span>Visual Stepper Timeline</span>
                        </button>
                      )}
                    </div>
                    <div className="table-wrap mt-4 shadow-xs border-black/15">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Corridor</th>
                            <th>Mode</th>
                            <th>Cargo</th>
                            <th>Stage</th>
                            <th>ETA</th>
                            {signedInRole === 'customer' && <th>Timeline</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {shipments.map((s) => (
                            <tr key={s.id}>
                              <td className="font-mono-num font-semibold">{s.id}</td>
                              <td>{s.corridor}</td>
                              <td className="font-mono-num">{s.mode}</td>
                              <td>{s.cargoSummary}</td>
                              <td className="font-mono-num">{resolveTrackingStage(s)}</td>
                              <td className="font-mono-num">{s.eta}</td>
                              {signedInRole === 'customer' && (
                                <td>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFocusedShipmentId(s.id);
                                      setTab('tracking');
                                    }}
                                    className="min-h-[44px] min-w-[72px] inline-flex items-center justify-center px-3.5 py-2 border border-black/25 bg-[#f7f6f1] font-mono-num text-xs font-semibold text-neutral-900 hover:bg-[#1d64d8] hover:text-white hover:border-[#1d64d8] transition-colors whitespace-nowrap"
                                  >
                                    Track
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {tab === 'messages' && (
                  <>
                    <div className="eyebrow">
                      Compliance &amp; Supplier Thread
                    </div>
                    <h3 className="text-xl font-bold mt-1 mb-4 text-neutral-900">
                      Trade Desk Messages
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="space-y-3">
                        {messages.map((m) => (
                          <article
                            key={m.id}
                            className="portal-surface-card p-4 space-y-1.5"
                          >
                            <small className="font-mono-num text-[11px] text-neutral-600 block">
                              {m.sender} · {m.roleLabel}
                            </small>
                            <b className="block text-sm font-bold text-neutral-900">{m.subject}</b>
                            <p className="text-xs text-neutral-700 leading-relaxed">{m.body}</p>
                            <span className="block font-mono-num text-[11px] text-neutral-600 pt-1">
                              {m.timestamp}
                            </span>
                          </article>
                        ))}
                      </div>

                      <form
                        onSubmit={handlePostMessage}
                        className="portal-surface-card p-5 space-y-3.5 h-max"
                      >
                        <div>
                          <label
                            htmlFor="desk-msg-subject"
                            className="block font-mono-num text-xs font-semibold text-neutral-800 mb-1.5"
                          >
                            Subject / Shipment Reference
                          </label>
                          <input
                            id="desk-msg-subject"
                            type="text"
                            required
                            maxLength={140}
                            value={msgSubject}
                            onChange={(e) => setMsgSubject(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="desk-msg-body"
                            className="block font-mono-num text-xs font-semibold text-neutral-800 mb-1.5"
                          >
                            Compliance Note or Supplier Instruction
                          </label>
                          <textarea
                            id="desk-msg-body"
                            required
                            maxLength={1200}
                            rows={4}
                            value={msgBody}
                            onChange={(e) => setMsgBody(e.target.value)}
                            className="w-full min-h-[110px] px-3 py-2.5 border border-black/25 bg-[#faf9f5] text-sm text-neutral-900"
                          />
                        </div>
                        <button type="submit" className="btn orange w-full">
                          Send to Trade Desk
                        </button>
                      </form>
                    </div>
                  </>
                )}

                {tab === 'profile' && (
                  <>
                    <div className="eyebrow">
                      Entity Compliance
                    </div>
                    <h3 className="text-xl font-bold mt-1 text-neutral-900">
                      Verified Trade Credentials
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                      <div className="portal-surface-card p-5 border-t-[3px] border-t-[#1d64d8]">
                        <small className="font-mono-num text-xs font-semibold text-neutral-600">
                          SESSION CREDENTIAL
                        </small>
                        <div className="font-bold text-base text-neutral-900 mt-1">
                          {userEmail || 'Authenticated Direct Role Session'}
                        </div>
                        {userCompany && (
                          <div className="text-xs text-neutral-700 mt-1">{userCompany}</div>
                        )}
                      </div>
                      <div className="portal-surface-card p-5 border-t-[3px] border-t-[#0f7650]">
                        <small className="font-mono-num text-xs font-semibold text-neutral-600">
                          WORKSPACE TIER
                        </small>
                        <div className="font-bold text-base text-neutral-900 mt-1">
                          {ROLE_META[signedInRole].label} · KYB Verified
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </main>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
