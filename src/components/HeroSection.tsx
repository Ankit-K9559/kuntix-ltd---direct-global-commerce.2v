import { useState } from 'react';

interface HeroSectionProps {
  onOpenPortal: () => void;
}

const CORRIDOR_MODES = [
  { id: 'land', code: '01', label: 'Land Freight', metric: '48h EU/UK' },
  { id: 'port', code: '02', label: 'Port Terminal', metric: '24/7 Berth' },
  { id: 'air', code: '03', label: 'Air Cargo', metric: '72h Express' },
  { id: 'ocean', code: '04', label: 'Ocean Vessel', metric: 'FCL / LCL' },
];

export function HeroSection({ onOpenPortal }: HeroSectionProps) {
  const [activeMode, setActiveMode] = useState('land');

  const jumpToCorridor = (id: string) => {
    setActiveMode(id);
    const el = document.getElementById(`scene-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="top" className="hero">
      <div className="hero-bg" aria-hidden="true" />

      <div className="hero-globe" aria-hidden="true">
        <span className="pin" style={{ left: '30%', top: '34%' }} />
        <span className="pin" style={{ left: '56%', top: '28%' }} />
        <span className="pin" style={{ left: '70%', top: '44%' }} />
        <span className="pin" style={{ left: '46%', top: '52%' }} />
      </div>

      <div className="hero-orbit" aria-hidden="true" />

      <div className="hero-meter">
        Active Global Trade Hubs
        <strong>48</strong>
      </div>

      <div className="hero-copy">
        <div className="eyebrow">Direct Global Commerce</div>
        <h1>
          Source Direct.
          <br />
          Move <em>Global.</em>
        </h1>
        <p>
          KUNTIX LTD connects verified manufacturers, regional wholesalers, and enterprise
          buyers through factory-direct sourcing, escrow-backed settlement, and multimodal
          freight corridors.
        </p>

        <div className="actions">
          <a href="#marketplace" className="btn orange">
            Explore Marketplace
          </a>
          <button type="button" className="btn" onClick={onOpenPortal}>
            Open Trade Portal
          </button>
        </div>
      </div>

      <div className="modes" aria-label="Freight Corridor Selector">
        {CORRIDOR_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mode ${activeMode === m.id ? 'active' : ''}`}
            onClick={() => jumpToCorridor(m.id)}
          >
            <b>{m.code}</b> {m.label} · {m.metric}
          </button>
        ))}
      </div>
    </section>
  );
}
