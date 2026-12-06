import { useEffect, useState } from 'react';

interface OpeningIntroProps {
  onFinish?: () => void;
}

export function OpeningIntro({ onFinish }: OpeningIntroProps) {
  const [done, setDone] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (done) {
      document.body.classList.remove('intro-active');
      onFinish?.();
      return;
    }

    document.body.classList.add('intro-active');
    const timer = window.setTimeout(() => {
      setDone(true);
      document.body.classList.remove('intro-active');
      onFinish?.();
    }, 2400);

    return () => {
      window.clearTimeout(timer);
      document.body.classList.remove('intro-active');
    };
  }, [done, onFinish]);

  if (done) {
    return null;
  }

  return (
    <div id="kxOpening" aria-label="KUNTIX LTD Intro">
      <div className="kx-open-vignette" />
      <div className="kx-open-grid" />
      <div className="kx-open-rings" aria-hidden="true">
        <div className="kx-open-ring" />
        <div className="kx-open-ring" />
        <div className="kx-open-ring" />
        <div className="kx-open-ring" />
      </div>
      <div className="kx-open-sweep" aria-hidden="true" />
      <div className="kx-open-core" aria-hidden="true" />

      <div className="kx-open-copy">
        <div className="kx-open-kicker">Direct Global Commerce</div>
        <div className="kx-open-logo">
          KUNT<span>I</span>X LTD
        </div>
      </div>

      <button
        type="button"
        className="kx-open-skip"
        onClick={() => {
          setDone(true);
          document.body.classList.remove('intro-active');
          onFinish?.();
        }}
      >
        Skip Intro
      </button>
    </div>
  );
}
