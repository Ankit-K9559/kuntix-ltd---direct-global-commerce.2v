import { useMemo, useState } from 'react';
import {
  Anchor,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck2,
  MessageSquare,
  PackageCheck,
  Plane,
  Search,
  ShieldCheck,
  Ship,
  Truck,
} from 'lucide-react';
import {
  ShipmentRecord,
  TrackingMilestone,
  TrackingStage,
} from '../types/commerce';
import { sanitizeFilename, sanitizeSingleLine } from '../utils/validation';

export const TRACKING_STAGES: TrackingStage[] = [
  'Processing',
  'In Transit',
  'Customs Clearance',
  'Delivered',
];

export function resolveTrackingStage(shipment: ShipmentRecord): TrackingStage {
  if (shipment.trackingStage) return shipment.trackingStage;
  switch (shipment.status) {
    case 'Loading':
      return 'Processing';
    case 'In Transit':
      return 'In Transit';
    case 'Customs Cleared':
      return 'Customs Clearance';
    case 'Delivered':
      return 'Delivered';
    default:
      return 'Processing';
  }
}

function buildFallbackMilestones(
  shipment: ShipmentRecord,
  activeStage: TrackingStage
): TrackingMilestone[] {
  if (shipment.milestones && shipment.milestones.length > 0) {
    return shipment.milestones;
  }

  const origin = shipment.corridor.split('→')[0]?.trim() || 'Origin Hub';
  const destination = shipment.corridor.split('→')[1]?.trim() || 'Destination Port';
  const activeIdx = TRACKING_STAGES.indexOf(activeStage);

  const defaults: TrackingMilestone[] = [
    {
      stage: 'Processing',
      location: `${origin} Consolidation Facility`,
      timestamp: 'Logged in KUNTIX Ledger',
      detail: `${shipment.cargoSummary} verified, sealed, and staged for ${shipment.mode} dispatch.`,
    },
    {
      stage: 'In Transit',
      location: `${shipment.corridor} Corridor`,
      timestamp: 'Active Carrier Leg',
      detail: `Cargo en route via ${shipment.mode} freight carrier toward destination gateway.`,
    },
    {
      stage: 'Customs Clearance',
      location: `${destination} Customs Desk`,
      timestamp: 'Pre-Arrival Review',
      detail: 'Commercial invoice, HS classification, and Bill of Lading cleared for release.',
    },
    {
      stage: 'Delivered',
      location: destination,
      timestamp: shipment.eta,
      detail: 'Consignee Proof of Delivery signed and escrow allocation finalized.',
    },
  ];

  return defaults.slice(0, activeIdx + 1);
}

function StageIcon({
  stage,
  mode,
  size = 16,
}: {
  stage: TrackingStage;
  mode: ShipmentRecord['mode'];
  size?: number;
}) {
  if (stage === 'Processing') return <PackageCheck size={size} />;
  if (stage === 'In Transit') {
    if (mode === 'Air') return <Plane size={size} />;
    if (mode === 'Ocean') return <Ship size={size} />;
    if (mode === 'Port') return <Anchor size={size} />;
    return <Truck size={size} />;
  }
  if (stage === 'Customs Clearance') return <ShieldCheck size={size} />;
  return <FileCheck2 size={size} />;
}

interface ShipmentTrackingViewProps {
  shipments: ShipmentRecord[];
  focusedShipmentId?: string | null;
  onContactDesk: (shipmentId: string) => void;
  onNotify: (message: string) => void;
}

type StageFilter = 'All' | 'Active' | TrackingStage;

export function ShipmentTrackingView({
  shipments,
  focusedShipmentId,
  onContactDesk,
  onNotify,
}: ShipmentTrackingViewProps) {
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<StageFilter>('All');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (focusedShipmentId) {
      initial[focusedShipmentId] = true;
    } else if (shipments[0]) {
      initial[shipments[0].id] = true;
    }
    return initial;
  });

  const stageCounts = useMemo(() => {
    const counts = {
      active: 0,
      processing: 0,
      inTransit: 0,
      customs: 0,
      delivered: 0,
    };
    shipments.forEach((s) => {
      const stage = resolveTrackingStage(s);
      if (stage !== 'Delivered') counts.active += 1;
      if (stage === 'Processing') counts.processing += 1;
      if (stage === 'In Transit') counts.inTransit += 1;
      if (stage === 'Customs Clearance') counts.customs += 1;
      if (stage === 'Delivered') counts.delivered += 1;
    });
    return counts;
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      const stage = resolveTrackingStage(s);
      const filterOk =
        stageFilter === 'All'
          ? true
          : stageFilter === 'Active'
            ? stage !== 'Delivered'
            : stage === stageFilter;
      const textOk =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.corridor.toLowerCase().includes(q) ||
        s.cargoSummary.toLowerCase().includes(q) ||
        (s.carrierRef || '').toLowerCase().includes(q);
      return filterOk && textOk;
    });
  }, [shipments, query, stageFilter]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadWaybill = (shipment: ShipmentRecord) => {
    const stage = resolveTrackingStage(shipment);
    const milestones = buildFallbackMilestones(shipment, stage);
    const lines = [
      'KUNTIX LTD — SHIPMENT TRACKING MANIFEST',
      `Shipment ID: ${sanitizeSingleLine(shipment.id, 40)}`,
      `Corridor: ${sanitizeSingleLine(shipment.corridor, 140)}`,
      `Freight Mode: ${sanitizeSingleLine(shipment.mode, 24)}`,
      `Carrier Reference: ${sanitizeSingleLine(shipment.carrierRef || 'KUNTIX Assigned Carrier', 120)}`,
      `Consignee: ${sanitizeSingleLine(shipment.client, 120)}`,
      `Cargo: ${sanitizeSingleLine(shipment.cargoSummary, 140)}`,
      `Declared Value: $${shipment.valueUsd.toLocaleString()} USD`,
      `Current Stage: ${sanitizeSingleLine(stage, 40)}`,
      `Estimated Arrival: ${sanitizeSingleLine(shipment.eta, 40)}`,
      '--------------------------------------------------',
      'MILESTONE TIMELINE:',
      ...milestones.map(
        (m) =>
          `[${sanitizeSingleLine(m.stage, 40)}] ${sanitizeSingleLine(m.timestamp, 60)} — ${sanitizeSingleLine(m.location, 120)}\n  ${sanitizeSingleLine(m.detail, 240)}`
      ),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFilename(shipment.id, 'shipment')}-tracking.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(`Downloaded tracking manifest for ${shipment.id}.`);
  };

  return (
    <div>
      <div className="eyebrow">
        Live Corridor Stepper
      </div>
      <h3 className="text-xl font-bold mt-1 text-neutral-900">Shipment Tracking</h3>
      <p className="text-sm text-neutral-700 mt-1">
        Follow real-time stage progression across factory processing, freight transit, customs
        clearance, and final dock delivery.
      </p>

      <div className="portal-cards">
        <div className="portal-card">
          <small>ACTIVE SHIPMENTS</small>
          <strong>{stageCounts.active}</strong>
        </div>
        <div className="portal-card">
          <small>IN TRANSIT</small>
          <strong>{stageCounts.inTransit}</strong>
        </div>
        <div className="portal-card">
          <small>CUSTOMS CLEARANCE</small>
          <strong>{stageCounts.customs}</strong>
        </div>
        <div className="portal-card">
          <small>DELIVERED</small>
          <strong>{stageCounts.delivered}</strong>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 my-5">
        <div className="flex items-center gap-2 bg-white border border-black/20 px-3 min-h-[44px] flex-1 min-w-[230px] shadow-xs">
          <Search size={16} className="text-neutral-600 shrink-0" />
          <input
            type="search"
            maxLength={120}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, corridor, or cargo"
            aria-label="Search tracked shipments"
            className="w-full min-h-[44px] py-2 bg-transparent text-xs font-mono-num outline-none text-neutral-900"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#dedcd4] border border-black/15 overflow-x-auto"
          role="group"
          aria-label="Filter shipments by stage"
        >
          {(
            ['All', 'Active', 'Processing', 'In Transit', 'Customs Clearance', 'Delivered'] as StageFilter[]
          ).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStageFilter(f)}
              className={`min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center text-xs font-mono-num whitespace-nowrap shrink-0 transition-colors ${
                stageFilter === f
                  ? 'bg-[#1d64d8] text-white font-semibold'
                  : 'text-neutral-800 bg-white/60 hover:bg-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filteredShipments.length === 0 ? (
        <div className="portal-surface-card p-10 text-center border-dashed border-black/25 text-sm text-neutral-700 font-mono-num">
          No shipments match your current search or stage filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredShipments.map((shipment) => {
            const currentStage = resolveTrackingStage(shipment);
            const activeIndex = TRACKING_STAGES.indexOf(currentStage);
            const milestones = buildFallbackMilestones(shipment, currentStage);
            const isExpanded = !!expandedIds[shipment.id] || focusedShipmentId === shipment.id;
            const milestoneByStage = new Map<TrackingStage, TrackingMilestone>();
            milestones.forEach((m) => milestoneByStage.set(m.stage, m));

            return (
              <article
                key={shipment.id}
                className="portal-surface-card p-5 md:p-6"
              >
                {/* Shipment Metadata Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-black/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono-num text-xs text-neutral-600">
                      <span className="font-bold text-neutral-900">{shipment.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{shipment.mode} Freight</span>
                      {shipment.carrierRef && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{shipment.carrierRef}</span>
                        </>
                      )}
                    </div>
                    <h4 className="text-xl font-bold text-neutral-900 mt-1">
                      {shipment.corridor}
                    </h4>
                    <p className="text-sm text-neutral-600 mt-0.5">
                      {shipment.cargoSummary} · Consignee: {shipment.client}
                    </p>
                  </div>

                  <div className="text-left md:text-right font-mono-num">
                    <div className="text-xs text-neutral-600">Current Stage</div>
                    <div className="text-sm font-bold text-[#1d64d8] mt-0.5">
                      {currentStage}
                    </div>
                    <div className="text-xs text-neutral-700 mt-1">
                      ETA {shipment.eta} · ${shipment.valueUsd.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Visual 4-Stage Stepper */}
                <div className="py-6">
                  <ol
                    className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-0 relative"
                    aria-label={`Tracking progress for ${shipment.id}`}
                  >
                    {TRACKING_STAGES.map((stage, idx) => {
                      const isCompleted = idx < activeIndex || currentStage === 'Delivered';
                      const isCurrent = idx === activeIndex && currentStage !== 'Delivered';
                      const isUpcoming = idx > activeIndex;
                      const stageMilestone = milestoneByStage.get(stage);

                      return (
                        <li
                          key={stage}
                          className="relative flex md:flex-col items-start md:items-center md:text-center gap-3 md:gap-2 pb-2 md:pb-0"
                        >
                          {/* Mobile vertical connector line */}
                          {idx < TRACKING_STAGES.length - 1 && (
                            <div
                              aria-hidden="true"
                              className={`md:hidden absolute left-[15px] top-8 bottom-[-16px] w-[2px] ${
                                idx < activeIndex ? 'bg-[#1d64d8]' : 'bg-black/20'
                              }`}
                            />
                          )}

                          {/* Desktop horizontal connector line (left half & right half) */}
                          {idx > 0 && (
                            <div
                              aria-hidden="true"
                              className={`hidden md:block absolute top-4 right-1/2 w-1/2 h-[2px] ${
                                idx <= activeIndex ? 'bg-[#1d64d8]' : 'bg-black/20'
                              }`}
                            />
                          )}
                          {idx < TRACKING_STAGES.length - 1 && (
                            <div
                              aria-hidden="true"
                              className={`hidden md:block absolute top-4 left-1/2 w-1/2 h-[2px] ${
                                idx < activeIndex ? 'bg-[#1d64d8]' : 'bg-black/20'
                              }`}
                            />
                          )}

                          {/* Stepper Node */}
                          <div
                            className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                              isCompleted
                                ? 'bg-[#1d64d8] border-[#1d64d8] text-white'
                                : isCurrent
                                  ? 'bg-[#e8f0fe] border-[#1d64d8] text-[#1d64d8]'
                                  : 'bg-[#f4f3ee] border-black/25 text-neutral-600'
                            }`}
                          >
                            {isCompleted ? (
                              <Check size={15} strokeWidth={2.5} />
                            ) : (
                              <StageIcon stage={stage} mode={shipment.mode} size={15} />
                            )}
                          </div>

                          {/* Stage Copy */}
                          <div className="md:px-2">
                            <div
                              className={`text-xs font-semibold ${
                                isUpcoming ? 'text-neutral-600' : 'text-neutral-900'
                              }`}
                            >
                              {stage}
                            </div>
                            <div className="font-mono-num text-[11px] text-neutral-600 mt-0.5">
                              {stageMilestone
                                ? stageMilestone.location
                                : isUpcoming
                                  ? 'Pending'
                                  : 'Scheduled'}
                            </div>
                            {stageMilestone && (
                              <div className="font-mono-num text-[11px] text-neutral-600 mt-0.5">
                                {stageMilestone.timestamp}
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* Action Footer & Expandable Timeline Log */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-black/10">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(shipment.id)}
                    className="min-h-[44px] px-3.5 py-2 inline-flex items-center gap-2 border border-black/15 bg-[#f7f6f1] text-xs font-mono-num font-semibold text-neutral-900 hover:border-[#1d64d8] hover:text-[#1d64d8] transition-colors"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    <span>
                      {isExpanded
                        ? 'Hide Milestone Timeline'
                        : `View Milestone Timeline (${milestones.length})`}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadWaybill(shipment)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 border border-black/25 bg-[#f7f6f1] text-xs font-mono-num font-medium text-neutral-900 hover:bg-[#e9e7df] whitespace-nowrap shrink-0"
                    >
                      <Download size={14} />
                      <span>Waybill Summary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onContactDesk(shipment.id)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#11181c] text-white text-xs font-mono-num font-medium hover:bg-[#1d64d8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageSquare size={14} />
                      <span>Message Customs Desk</span>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 border border-[#c7d2e0] bg-[#f3f5f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] p-4">
                    <div className="font-mono-num text-[11px] font-semibold text-neutral-700 mb-3">
                      CHRONOLOGICAL MILESTONE LOG · {shipment.id}
                    </div>
                    <ol className="space-y-4">
                      {[...milestones].reverse().map((m, i) => (
                        <li
                          key={`${shipment.id}-${m.stage}-${i}`}
                          className="flex items-start gap-3 pb-3 border-b border-black/10 last:border-b-0 last:pb-0"
                        >
                          <div className="mt-0.5 w-7 h-7 rounded-full bg-[#e3ecfc] text-[#1d64d8] flex items-center justify-center shrink-0">
                            <StageIcon stage={m.stage} mode={shipment.mode} size={14} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-xs font-bold text-neutral-900">
                                {m.stage} — {m.location}
                              </span>
                              <span className="font-mono-num text-[11px] text-neutral-600">
                                {m.timestamp}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
                              {m.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
