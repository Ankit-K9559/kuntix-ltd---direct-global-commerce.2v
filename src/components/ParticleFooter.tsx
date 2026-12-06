import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
}

export function ParticleFooter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let rafId = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const buildParticles = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement('canvas');
      off.width = Math.floor(width);
      off.height = Math.floor(height);
      const octx = off.getContext('2d');
      if (!octx) return;

      const fontSize = Math.max(46, Math.min(width * 0.145, 210));
      octx.clearRect(0, 0, off.width, off.height);
      octx.font = `900 ${fontSize}px Archivo, Arial, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#ffffff';
      octx.fillText('KUNTIX LTD', off.width / 2, off.height / 2);

      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const step = width < 640 ? 5 : 6;
      const next: Particle[] = [];

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const alpha = data[(y * off.width + x) * 4 + 3];
          if (alpha > 128) {
            const isOrange = Math.abs(x - off.width * 0.45) < fontSize * 0.35 || Math.random() < 0.14;
            next.push({
              x: prefersReduced ? x : x + (Math.random() - 0.5) * 60,
              y: prefersReduced ? y : y + (Math.random() - 0.5) * 60,
              tx: x,
              ty: y,
              vx: 0,
              vy: 0,
              size: width < 640 ? 1.5 : 1.9,
              color: isOrange ? '#ff6b22' : '#f5f3ec',
            });
          }
        }
      }
      particles = next;
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const radius = 110;
            if (distSq < radius * radius && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = ((radius - dist) / radius) * 6.5;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx += (p.tx - p.x) * 0.085;
          p.vy += (p.ty - p.y) * 0.085;
          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }

        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = touch.clientX - rect.left;
      pointer.y = touch.clientY - rect.top;
      pointer.active = true;
    };

    buildParticles();
    tick();

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) buildParticles();
      });
    }

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvas.addEventListener('touchend', handleLeave);
    window.addEventListener('resize', buildParticles);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleLeave);
      window.removeEventListener('resize', buildParticles);
    };
  }, []);

  return (
    <>
      <section className="particle-footer" aria-label="Interactive KUNTIX LTD Particle Canvas">
        <div className="particle-glow" aria-hidden="true" />
        <canvas id="particleLogoCanvas" ref={canvasRef} />

        <div className="particle-top">
          <b>
            KUNT<span>I</span>X LTD
          </b>
          <span>Move cursor across wordmark</span>
        </div>

        <div className="particle-bottom">
          <span>London · Shenzhen · Rotterdam · Dubai</span>
          <span>Direct Global Commerce</span>
        </div>
      </section>

      <footer className="pro-footer">
        <div className="pro-footer-top">
          <div>
            <h3>KUNTIX LTD</h3>
            <p>
              Direct global commerce infrastructure connecting verified factories, regional
              wholesalers, and institutional buyers across land, port, air, and ocean corridors.
            </p>
          </div>
          <div>
            <h3>Corridors</h3>
            <a href="#scene-land">Inland Drayage</a>
            <a href="#scene-port">Port Terminals</a>
            <a href="#scene-air">Air Express Cargo</a>
            <a href="#scene-ocean">Ocean FCL / LCL</a>
          </div>
          <div>
            <h3>Commerce</h3>
            <a href="#services">Capabilities</a>
            <a href="#marketplace">Marketplace</a>
            <a href="#ledger">Trade Ledger</a>
            <a href="#contact">Request Quote</a>
          </div>
          <div>
            <h3>Regional Desks</h3>
            <p>London HQ · 18 Bishopsgate</p>
            <p>Shenzhen Consolidation Hub</p>
            <p>Rotterdam Maasvlakte Berth</p>
            <p>Dubai Jebel Ali Free Zone</p>
          </div>
        </div>

        <div className="pro-footer-bottom">
          <span>&copy; 2026 KUNTIX LTD. All rights reserved.</span>
          <span>Direct Sourcing · Escrow Settlement · Multimodal Freight</span>
        </div>
      </footer>

      <button
        type="button"
        className={`floating-top ${showTop ? 'show' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
      >
        <ArrowUp size={18} />
      </button>
    </>
  );
}
