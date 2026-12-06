import {
  Anchor,
  ArrowUpRight,
  Boxes,
  Factory,
  Plane,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { PROCESS_STEPS, SERVICES_LIST } from '../data/mockCommerce';

const SERVICE_ICONS = [Factory, Boxes, Anchor, Plane, Ship, ShieldCheck];

const WHY_ROWS = [
  {
    num: '01',
    title: 'Zero Intermediary Markups',
    desc: 'Direct mill contracts eliminate regional trading layers, improving landed unit margins by 14–22%.',
  },
  {
    num: '02',
    title: 'Escrow Tied to Inspection',
    desc: 'Settlement releases only after SGS dimensional verification and verified carrier Bill of Lading.',
  },
  {
    num: '03',
    title: 'Unified Customs & Drayage',
    desc: 'One commercial invoice and HS classification dossier covering factory pickup through destination berth.',
  },
  {
    num: '04',
    title: 'Real-Time Corridor Telemetry',
    desc: 'Live container location, reefer temperature, and customs clearance state visible inside one portal.',
  },
];

export function ServicesAndProcess() {
  return (
    <>
      <section id="services" className="services">
        <div className="service-head">
          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>
              Core Infrastructure
            </div>
            <h2>
              Built for
              <br />
              Direct <em>Trade.</em>
            </h2>
          </div>
          <p>
            Every shipment combines audited manufacturing capacity, bonded consolidation, customs
            brokerage, and milestone-protected settlement in a single operational stack.
          </p>
        </div>

        <div className="service-grid">
          {SERVICES_LIST.map((service, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
            return (
              <article key={service.num} className="service">
                <span className="n">
                  {service.num} · {service.tag}
                </span>
                <span className="icon" aria-hidden="true">
                  <Icon size={26} strokeWidth={1.6} />
                </span>
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      <div className="proof-strip" aria-label="Platform Performance Metrics">
        <div className="proof-item">
          <strong>48+ Ports</strong>
          <span>Direct Customs Clearance</span>
        </div>
        <div className="proof-item">
          <strong>1,240 Mills</strong>
          <span>ISO &amp; Capacity Audited</span>
        </div>
        <div className="proof-item">
          <strong>99.2%</strong>
          <span>On-Schedule Clearance Rate</span>
        </div>
        <div className="proof-item">
          <strong>$420M+</strong>
          <span>Annual Settled Trade Volume</span>
        </div>
      </div>

      <section id="workflow" className="process">
        <div className="process-head">
          <div>
            <div className="eyebrow">Procurement Workflow</div>
            <h2>
              Four Steps
              <br />
              to <em>Delivery.</em>
            </h2>
          </div>
          <p>
            Replace fragmented spreadsheets, brokers, and forwarding agents with a deterministic
            four-stage sourcing pipeline from BOM upload to warehouse dock.
          </p>
        </div>

        <div className="process-grid">
          {PROCESS_STEPS.map((step) => (
            <article key={step.num} className="process-card">
              <span className="num">Step {step.num}</span>
              <span className="arrow" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="why">
        <div className="why-grid">
          <div className="why-copy">
            <div className="eyebrow">Operational Advantage</div>
            <h2>
              Why Teams
              <br />
              Move on <em>KUNTIX.</em>
            </h2>
            <p>
              Enterprise buyers, regional wholesalers, and Tier-1 plants operate on shared
              verification standards, transparent landed pricing, and guaranteed settlement rules.
            </p>
          </div>

          <div className="why-list">
            {WHY_ROWS.map((row) => (
              <div key={row.num} className="why-row">
                <b>{row.num}</b>
                <div>
                  <h3>{row.title}</h3>
                  <p>{row.desc}</p>
                </div>
                <ArrowUpRight size={18} className="text-neutral-400 justify-self-end" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
