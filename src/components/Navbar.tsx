import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { PortalRole } from '../types/commerce';

interface NavbarProps {
  cartCount: number;
  signedInRole: PortalRole | null;
  onOpenCart: () => void;
  onOpenPortal: () => void;
}

const NAV_ITEMS = [
  { href: '#corridors', label: 'Corridors' },
  { href: '#services', label: 'Capabilities' },
  { href: '#marketplace', label: 'Marketplace' },
  { href: '#ledger', label: 'Operations' },
  { href: '#contact', label: 'Contact' },
];

export function Navbar({
  cartCount,
  signedInRole,
  onOpenCart,
  onOpenPortal,
}: NavbarProps) {
  const [scrollPct, setScrollPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 960) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      <div
        className="scroll-progress"
        style={{ width: `${scrollPct}%` }}
        aria-hidden="true"
      />

      <header className="nav">
        <a href="#top" className="brand" onClick={() => setMenuOpen(false)}>
          KUNT<i>I</i>X LTD
        </a>

        <nav className="navlinks" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="navbtn flex items-center gap-1.5"
            onClick={onOpenCart}
            aria-label={`Open Quote Cart with ${cartCount} items`}
          >
            <ShoppingBag size={14} className="sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">Quote Cart</span>
            <span className="sm:hidden">Cart</span>
            <span>
              (<span className="count">{cartCount}</span>)
            </span>
          </button>

          <button
            type="button"
            className="navbtn primary hidden sm:inline-flex items-center justify-center"
            onClick={onOpenPortal}
          >
            {signedInRole ? 'Trade Portal' : 'Sign In'}
          </button>

          <button
            type="button"
            className="nav-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <nav className="mobile-nav-links">
            {NAV_ITEMS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
              >
                <span className="mobile-nav-num">0{idx + 1}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>

          <div className="mobile-nav-actions">
            <button
              type="button"
              className="btn orange w-full"
              onClick={() => {
                setMenuOpen(false);
                onOpenPortal();
              }}
            >
              {signedInRole ? 'Open Trade Portal' : 'Sign In to Trade Portal'}
            </button>
            <button
              type="button"
              className="btn w-full"
              onClick={() => {
                setMenuOpen(false);
                onOpenCart();
              }}
            >
              Quote Cart ({cartCount})
            </button>
          </div>
        </div>
      )}

      <aside className="kx-quick-rail" aria-label="Section Quick Navigation">
        <a href="#top">
          01<span>Overview</span>
        </a>
        <a href="#corridors">
          02<span>Corridors</span>
        </a>
        <a href="#services">
          03<span>Capabilities</span>
        </a>
        <a href="#marketplace">
          04<span>Marketplace</span>
        </a>
        <a href="#ledger">
          05<span>Operations</span>
        </a>
        <a href="#contact">
          06<span>Request Quote</span>
        </a>
      </aside>
    </>
  );
}
