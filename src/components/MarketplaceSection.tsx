import { useEffect, useMemo, useRef, useState } from 'react';
import { Package, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { CORRIDOR_MONTHLY_VOLUME } from '../data/mockCommerce';
import { Product, ProductCategory, ShipmentRecord } from '../types/commerce';
import { clampInteger, sanitizeSingleLine } from '../utils/validation';

interface MarketplaceSectionProps {
  products: Product[];
  shipments: ShipmentRecord[];
  onAddToCart: (product: Product, qty: number) => void;
  onQuickRfq: (product: Product) => void;
  onAddShipment: (shipment: ShipmentRecord) => void;
}

const CATEGORIES: ProductCategory[] = [
  'All',
  'Industrial',
  'Energy',
  'Electronics',
  'Logistics',
];

export function MarketplaceSection({
  products,
  shipments,
  onAddToCart,
  onQuickRfq,
  onAddShipment,
}: MarketplaceSectionProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'moq'>('featured');

  const [ledgerFilter, setLedgerFilter] = useState('');
  const [modeFilter, setModeFilter] = useState<'All' | ShipmentRecord['mode']>('All');
  const [newCorridor, setNewCorridor] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newMode, setNewMode] = useState<ShipmentRecord['mode']>('Ocean');
  const [newValue, setNewValue] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = category === 'All' || p.category === category;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.unitPrice - b.unitPrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.unitPrice - a.unitPrice);
    if (sortBy === 'moq') return [...list].sort((a, b) => a.moq - b.moq);
    return list;
  }, [products, search, category, sortBy]);

  const filteredShipments = useMemo(() => {
    const q = ledgerFilter.trim().toLowerCase();
    return shipments.filter((s) => {
      const modeOk = modeFilter === 'All' || s.mode === modeFilter;
      const qOk =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.corridor.toLowerCase().includes(q) ||
        s.client.toLowerCase().includes(q) ||
        s.cargoSummary.toLowerCase().includes(q);
      return modeOk && qOk;
    });
  }, [shipments, ledgerFilter, modeFilter]);

  const totalLedgerValue = useMemo(
    () => shipments.reduce((sum, s) => sum + s.valueUsd, 0),
    [shipments]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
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

      const padL = 44;
      const padR = 20;
      const padT = 24;
      const padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxVal = 90;

      // Grid lines
      ctx.strokeStyle = 'rgba(17, 24, 28, 0.08)';
      ctx.lineWidth = 1;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#5b656a';

      for (let i = 0; i <= 4; i++) {
        const y = padT + (plotH / 4) * i;
        const val = Math.round(maxVal - (maxVal / 4) * i);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillText(`${val}k`, 6, y + 3);
      }

      const groupW = plotW / CORRIDOR_MONTHLY_VOLUME.length;
      const barW = Math.min(18, groupW * 0.22);

      CORRIDOR_MONTHLY_VOLUME.forEach((m, idx) => {
        const gx = padL + idx * groupW + groupW / 2;

        const oceanH = (m.ocean / maxVal) * plotH;
        const airH = (m.air / maxVal) * plotH;
        const landH = (m.land / maxVal) * plotH;

        ctx.fillStyle = '#164b5d';
        ctx.fillRect(gx - barW * 1.6, padT + plotH - oceanH, barW, oceanH);

        ctx.fillStyle = '#ff6b22';
        ctx.fillRect(gx - barW * 0.5, padT + plotH - airH, barW, airH);

        ctx.fillStyle = '#11181c';
        ctx.fillRect(gx + barW * 0.6, padT + plotH - landH, barW, landH);

        ctx.fillStyle = '#4f595e';
        ctx.textAlign = 'center';
        ctx.fillText(m.label, gx, h - 10);
      });

      // Legend
      ctx.textAlign = 'left';
      const legendItems = [
        { label: 'Ocean TEU', color: '#164b5d' },
        { label: 'Air Tonnage', color: '#ff6b22' },
        { label: 'Land Linehaul', color: '#11181c' },
      ];
      let lx = padL;
      legendItems.forEach((item) => {
        ctx.fillStyle = item.color;
        ctx.fillRect(lx, 6, 10, 10);
        ctx.fillStyle = '#11181c';
        ctx.fillText(item.label, lx + 15, 15);
        lx += 110;
      });
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [shipments]);

  const handleLogShipment = (e: React.FormEvent) => {
    e.preventDefault();
    const safeCorridor = sanitizeSingleLine(newCorridor, 140);
    const safeClient = sanitizeSingleLine(newClient, 120);
    if (!safeCorridor || !safeClient) return;

    const numericVal = clampInteger(newValue, 1000, 100000000, 1000);
    const transitDays = newMode === 'Air' ? 7 : newMode === 'Ocean' ? 22 : 10;
    const etaDate = new Date(Date.now() + transitDays * 86400000).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
    const originHub = safeCorridor.split('→')[0]?.trim() || safeCorridor;

    const created: ShipmentRecord = {
      id: `SHP-${Math.floor(8850 + Math.random() * 900)}`,
      corridor: safeCorridor,
      mode: newMode,
      client: safeClient,
      cargoSummary: 'Consolidated Commercial Freight',
      valueUsd: numericVal,
      status: 'Loading',
      eta: etaDate,
      trackingStage: 'Processing',
      milestones: [
        {
          stage: 'Processing',
          location: `${originHub} Consolidation Terminal`,
          timestamp: 'Just now',
          detail: `${newMode} freight dispatch registered for ${safeClient}.`,
        },
      ],
    };
    onAddShipment(created);
    setNewCorridor('');
    setNewClient('');
    setNewValue('');
  };

  return (
    <>
      <section id="marketplace" className="market">
        <div className="market-top">
          <div>
            <div className="eyebrow" style={{ marginBottom: 12 }}>
              Direct Factory Catalog
            </div>
            <h2>
              Wholesale
              <br />
              <em>Marketplace.</em>
            </h2>
          </div>
          <p>
            Verified industrial, energy, electronics, and logistics hardware priced directly at
            factory MOQ with instant quote-cart settlement or custom RFQ allocation.
          </p>
        </div>

        <div className="market-tools">
          <div className="search-wrap">
            <Search size={16} className="text-neutral-500" />
            <input
              type="search"
              maxLength={120}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKUs, suppliers, or ports"
              aria-label="Search Marketplace"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategory)}
            aria-label="Filter by category"
            className="flex-1 sm:flex-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc' | 'moq')
            }
            aria-label="Sort products"
            className="flex-1 sm:flex-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="moq">Lowest MOQ First</option>
          </select>
        </div>

        <div className="products">
          {filteredProducts.length === 0 ? (
            <div className="empty-market">
              No catalog SKUs match your current search or category filter. Try clearing filters or
              submitting a custom RFQ below.
            </div>
          ) : (
            filteredProducts.map((product) => (
              <article key={product.id} className="product">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-black/10">
                    <div className="flex items-center gap-2 font-mono-num text-[11px] font-semibold text-neutral-700">
                      <Package size={15} className="text-[#ff6b22]" />
                      <span>{product.visualCode}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-neutral-600">
                      {product.category} · {product.incoterm}
                    </span>
                  </div>

                  <small>
                    {product.sku} · {product.origin}
                  </small>
                  <h3>{product.name}</h3>
                  <p className="text-xs text-neutral-600 mt-1">{product.supplier}</p>
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="price">${product.unitPrice.toLocaleString()}</span>
                    <span className="font-mono-num text-[11px] text-neutral-600">
                      MOQ {product.moq} {product.unit}s · {product.leadTimeDays}d lead
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 mt-3">
                    <button
                      type="button"
                      className="btn dark"
                      onClick={() => onAddToCart(product, product.moq)}
                    >
                      Add MOQ ({product.moq}) to Cart
                    </button>
                    <button
                      type="button"
                      className="btn !text-neutral-800 !border-black/20 hover:!bg-black/5"
                      onClick={() => onQuickRfq(product)}
                    >
                      Request Custom Volume RFQ
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section id="ledger" className="admin">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="eyebrow" style={{ marginBottom: 10 }}>
              Live Corridor Operations
            </div>
            <h2>
              Trade <em>Ledger.</em>
            </h2>
          </div>
          <p className="max-w-md text-sm text-neutral-700 leading-relaxed">
            Monitor active multimodal container movements, inspect monthly freight throughput, or
            register a new dispatch directly into the live corridor ledger.
          </p>
        </div>

        <div className="stats">
          <div className="stat">
            <small>ACTIVE SHIPMENTS</small>
            <strong>{shipments.length}</strong>
          </div>
          <div className="stat">
            <small>MANIFEST VALUE (USD)</small>
            <strong>${(totalLedgerValue / 1000).toFixed(1)}k</strong>
          </div>
          <div className="stat">
            <small>CATALOG SKUS</small>
            <strong>{products.length}</strong>
          </div>
          <div className="stat">
            <small>CLEARANCE SLA</small>
            <strong>99.2%</strong>
          </div>
        </div>

        <div className="tools">
          <input
            type="text"
            maxLength={120}
            value={ledgerFilter}
            onChange={(e) => setLedgerFilter(e.target.value)}
            placeholder="Filter by ID, route, or client"
            aria-label="Filter shipment ledger"
            className="flex-1 min-w-[220px]"
          />
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'All' | ShipmentRecord['mode'])}
            aria-label="Filter by freight mode"
          >
            <option value="All">All Modes</option>
            <option value="Ocean">Ocean</option>
            <option value="Air">Air</option>
            <option value="Land">Land</option>
            <option value="Port">Port</option>
          </select>
        </div>

        <div className="chart">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-num text-xs font-semibold text-neutral-700 flex items-center gap-2">
              <SlidersHorizontal size={14} /> Monthly Corridor Volume (Thousand Metric Units)
            </span>
            <span className="font-mono-num text-xs text-neutral-500">H2 2026 Throughput</span>
          </div>
          <canvas ref={canvasRef} />
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Shipment ID</th>
                <th>Corridor</th>
                <th>Mode</th>
                <th>Client / Consignee</th>
                <th>Cargo</th>
                <th>Value (USD)</th>
                <th>Status</th>
                <th>ETA</th>
              </tr>
            </thead>
            <tbody>
              {filteredShipments.map((s) => (
                <tr key={s.id}>
                  <td className="font-mono-num font-semibold">{s.id}</td>
                  <td>{s.corridor}</td>
                  <td className="font-mono-num">{s.mode}</td>
                  <td>{s.client}</td>
                  <td className="text-neutral-600">{s.cargoSummary}</td>
                  <td className="font-mono-num font-semibold">${s.valueUsd.toLocaleString()}</td>
                  <td className="font-mono-num">{s.status}</td>
                  <td className="font-mono-num">{s.eta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleLogShipment}
          className="mt-5 bg-white p-5 border border-black/10 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label htmlFor="ledger-corridor" className="block font-mono-num text-[11px] text-neutral-600 mb-1">
              Origin → Destination
            </label>
            <input
              id="ledger-corridor"
              type="text"
              required
              maxLength={140}
              value={newCorridor}
              onChange={(e) => setNewCorridor(e.target.value)}
              className="w-full p-2.5 border border-black/20 text-xs font-mono-num bg-white"
            />
          </div>
          <div>
            <label htmlFor="ledger-client" className="block font-mono-num text-[11px] text-neutral-600 mb-1">
              Consignee / Client
            </label>
            <input
              id="ledger-client"
              type="text"
              required
              maxLength={120}
              value={newClient}
              onChange={(e) => setNewClient(e.target.value)}
              className="w-full p-2.5 border border-black/20 text-xs font-mono-num bg-white"
            />
          </div>
          <div>
            <label htmlFor="ledger-mode" className="block font-mono-num text-[11px] text-neutral-600 mb-1">
              Freight Mode
            </label>
            <select
              id="ledger-mode"
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as ShipmentRecord['mode'])}
              className="w-full p-2.5 border border-black/20 text-xs font-mono-num bg-white"
            >
              <option value="Ocean">Ocean</option>
              <option value="Air">Air</option>
              <option value="Land">Land</option>
              <option value="Port">Port</option>
            </select>
          </div>
          <div>
            <label htmlFor="ledger-value" className="block font-mono-num text-[11px] text-neutral-600 mb-1">
              Declared Value (USD)
            </label>
            <input
              id="ledger-value"
              type="number"
              required
              min={1000}
              max={100000000}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="w-full p-2.5 border border-black/20 text-xs font-mono-num bg-white"
            />
          </div>
          <button
            type="submit"
            className="btn orange flex items-center justify-center gap-2 !py-3"
          >
            <Plus size={15} /> Log Dispatch
          </button>
        </form>
      </section>
    </>
  );
}
