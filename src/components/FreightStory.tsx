import { useEffect, useRef } from 'react';

export function FreightStory() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const pages = Array.from(root.querySelectorAll<HTMLElement>('.kx-page'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.15 }
    );

    pages.forEach((p) => observer.observe(p));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="ticker" aria-label="Active Trade Corridors">
        <div className="ticker-track">
          <span>
            SHENZHEN <b>·</b> ROTTERDAM <b>·</b> HAMBURG <b>·</b> SINGAPORE <b>·</b> DUBAI JEBEL ALI{' '}
            <b>·</b> LOS ANGELES <b>·</b> OSAKA <b>·</b> FELIXSTOWE <b>·</b> BUSAN <b>·</b> NINGBO{' '}
            <b>·</b> SHENZHEN <b>·</b> ROTTERDAM <b>·</b> HAMBURG <b>·</b> SINGAPORE <b>·</b> DUBAI
            JEBEL ALI <b>·</b> LOS ANGELES <b>·</b> OSAKA <b>·</b> FELIXSTOWE
          </span>
        </div>
      </div>

      <div className="trade-console">
        <div className="console-item">
          <span>01</span>
          <div>
            <b>DIRECT FACTORY ACCESS</b>
            <small>1,200+ audited OEM &amp; ODM plants</small>
          </div>
        </div>
        <div className="console-item">
          <span>02</span>
          <div>
            <b>ESCROW SETTLEMENT</b>
            <small>Milestone release on Bill of Lading</small>
          </div>
        </div>
        <div className="console-item">
          <span>03</span>
          <div>
            <b>MULTIMODAL TRACKING</b>
            <small>Land, port crane, air &amp; ocean legs</small>
          </div>
        </div>
        <div className="console-item">
          <span>04</span>
          <div>
            <b>CUSTOMS &amp; COMPLIANCE</b>
            <small>Pre-cleared HS dossiers in 48 ports</small>
          </div>
        </div>
        <div className="console-cta">
          <a href="#contact">Request Freight Quote</a>
        </div>
      </div>

      <div id="corridors" ref={sectionRef} className="kx-pages">
        {/* Scene 1: Land Freight */}
        <section id="scene-land" className="kx-page">
          <div className="kx-page-bg" />
          <div className="kx-road" />

          <div className="kx-page-copy">
            <div className="eyebrow">01 · Inland Drayage &amp; Linehaul</div>
            <h2>
              Factory Gate
              <br />
              to <em>Highway.</em>
            </h2>
            <p>
              GPS-monitored tractor fleets move sealed containers directly from manufacturing floors
              in Shenzhen, Ruhr, and Osaka to bonded consolidation yards on tight dispatch windows.
            </p>
          </div>

          <div className="kx-cargo" aria-hidden="true">
            <svg viewBox="0 0 360 190" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="20" y="30" width="320" height="130" rx="4" fill="#ff6b22" />
              <rect x="34" y="44" width="292" height="102" stroke="#11181c" strokeWidth="2" opacity="0.22" />
              <g stroke="#11181c" strokeWidth="3" opacity="0.18">
                <line x1="70" y1="45" x2="70" y2="145" />
                <line x1="105" y1="45" x2="105" y2="145" />
                <line x1="140" y1="45" x2="140" y2="145" />
                <line x1="175" y1="45" x2="175" y2="145" />
                <line x1="210" y1="45" x2="210" y2="145" />
                <line x1="245" y1="45" x2="245" y2="145" />
                <line x1="280" y1="45" x2="280" y2="145" />
              </g>
              <text
                x="180"
                y="102"
                textAnchor="middle"
                fill="#11181c"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="26"
                letterSpacing="4"
              >
                KUNTIX
              </text>
            </svg>
          </div>

          <div className="kx-truck" aria-hidden="true">
            <svg viewBox="0 0 820 260" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Trailer */}
              <rect x="30" y="45" width="510" height="142" rx="6" fill="#182227" />
              <rect x="44" y="59" width="482" height="114" fill="#212e35" />
              <rect x="30" y="168" width="510" height="19" fill="#ff6b22" />
              <text
                x="285"
                y="126"
                textAnchor="middle"
                fill="#f5f3ec"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="38"
                letterSpacing="8"
              >
                KUNTIX LOGISTICS
              </text>
              {/* Cab */}
              <path d="M555 75 H675 L735 125 V187 H555 V75 Z" fill="#f5f3ec" />
              <path d="M620 90 H668 L712 126 H620 V90 Z" fill="#0b1519" />
              <rect x="555" y="168" width="180" height="19" fill="#122027" />
              <rect x="720" y="150" width="16" height="12" fill="#ff6b22" />
              {/* Wheels */}
              <circle cx="120" cy="202" r="28" fill="#0b1519" stroke="#39464d" strokeWidth="7" />
              <circle cx="190" cy="202" r="28" fill="#0b1519" stroke="#39464d" strokeWidth="7" />
              <circle cx="465" cy="202" r="28" fill="#0b1519" stroke="#39464d" strokeWidth="7" />
              <circle cx="620" cy="202" r="28" fill="#0b1519" stroke="#39464d" strokeWidth="7" />
              <circle cx="695" cy="202" r="28" fill="#0b1519" stroke="#39464d" strokeWidth="7" />
            </svg>
          </div>
        </section>

        {/* Scene 2: Port Terminal */}
        <section id="scene-port" className="kx-page kx-port">
          <div className="kx-port-bg" />
          <div className="kx-port-grid" />

          <div className="kx-page-copy right">
            <div className="eyebrow">02 · Automated Port Terminals</div>
            <h2>
              Berth Priority.
              <br />
              Zero <em>Bottleneck.</em>
            </h2>
            <p>
              Pre-filed customs manifests and direct gantry scheduling move consolidated 20ft and
              40ft containers straight from inland rail to deep-water vessels.
            </p>
          </div>

          <div className="kx-crane" aria-hidden="true">
            <svg viewBox="0 0 900 460" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="40" y="105" width="760" height="22" fill="#ff6b22" />
              <rect x="330" y="25" width="28" height="410" fill="#182227" />
              <rect x="520" y="25" width="28" height="410" fill="#182227" />
              <line x1="344" y1="25" x2="110" y2="105" stroke="#182227" strokeWidth="5" />
              <line x1="534" y1="25" x2="770" y2="105" stroke="#182227" strokeWidth="5" />
              <line x1="344" y1="150" x2="534" y2="270" stroke="#182227" strokeWidth="6" />
              <line x1="534" y1="150" x2="344" y2="270" stroke="#182227" strokeWidth="6" />
              <rect x="195" y="127" width="85" height="24" fill="#11181c" />
              <line x1="215" y1="151" x2="215" y2="280" stroke="#11181c" strokeWidth="4" />
              <line x1="260" y1="151" x2="260" y2="280" stroke="#11181c" strokeWidth="4" />
            </svg>
          </div>

          <div className="kx-lifted-box" aria-hidden="true">
            <svg viewBox="0 0 380 200" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="20" y="25" width="340" height="150" rx="4" fill="#164b5d" />
              <rect x="34" y="39" width="312" height="122" stroke="#f5f3ec" strokeWidth="2" opacity="0.24" />
              <rect x="20" y="146" width="340" height="29" fill="#ff6b22" />
              <text
                x="190"
                y="108"
                textAnchor="middle"
                fill="#f5f3ec"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="28"
                letterSpacing="5"
              >
                KX-40HC
              </text>
            </svg>
          </div>
        </section>

        {/* Scene 3: Air Cargo */}
        <section id="scene-air" className="kx-page kx-air">
          <div className="kx-air-glow" />

          <div className="kx-page-copy">
            <div className="eyebrow">03 · Time-Critical Air Freight</div>
            <h2>
              High-Value
              <br />
              <em>72-Hour</em> Air.
            </h2>
            <p>
              Dedicated main-deck freighter capacity for precision electronics, tooling replacements,
              and high-velocity wholesale launches across Asia, Europe, and North America.
            </p>
          </div>

          <div className="kx-plane" aria-hidden="true">
            <svg viewBox="0 0 920 260" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Wing back */}
              <polygon points="410,120 550,25 605,30 505,125" fill="#70848c" />
              {/* Tail fin */}
              <polygon points="85,120 35,28 115,32 185,120" fill="#ff6b22" />
              {/* Fuselage */}
              <path
                d="M70 135 C70 112 115 104 200 104 H745 C815 104 865 124 880 140 C865 156 815 166 745 166 H165 C105 166 70 152 70 135 Z"
                fill="#122027"
              />
              <rect x="210" y="138" width="540" height="11" fill="#ff6b22" />
              <path d="M775 116 H825 L850 132 H775 V116 Z" fill="#91b8ca" />
              <text
                x="470"
                y="131"
                textAnchor="middle"
                fill="#f5f3ec"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="22"
                letterSpacing="7"
              >
                KUNTIX CARGO
              </text>
              {/* Wing front */}
              <polygon points="365,148 210,235 280,238 495,152" fill="#293d47" />
              <rect x="330" y="168" width="66" height="26" rx="10" fill="#0b1519" />
            </svg>
          </div>
        </section>

        {/* Scene 4: Ocean Vessel */}
        <section id="scene-ocean" className="kx-page kx-ocean">
          <div className="kx-ocean-glow" />
          <div className="kx-waves" />

          <div className="kx-page-copy white right">
            <div className="eyebrow">04 · Deep-Sea Maritime Corridors</div>
            <h2>
              Global Ocean
              <br />
              <em>Scale.</em>
            </h2>
            <p>
              Contracted vessel slots across trans-Pacific and Asia-Europe lanes with live AIS
              routing, temperature-controlled reefer monitoring, and guaranteed port arrival SLAs.
            </p>
          </div>

          <div className="kx-ship" aria-hidden="true">
            <svg viewBox="0 0 960 280" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Container stacks */}
              <rect x="190" y="65" width="95" height="36" fill="#ff6b22" />
              <rect x="292" y="65" width="95" height="36" fill="#397b86" />
              <rect x="394" y="65" width="95" height="36" fill="#f5f3ec" />
              <rect x="496" y="65" width="95" height="36" fill="#ff6b22" />
              <rect x="160" y="106" width="110" height="38" fill="#164b5d" />
              <rect x="278" y="106" width="110" height="38" fill="#ff6b22" />
              <rect x="396" y="106" width="110" height="38" fill="#2d4752" />
              <rect x="514" y="106" width="110" height="38" fill="#e6e2d5" />
              {/* Bridge */}
              <rect x="650" y="42" width="92" height="102" fill="#f5f3ec" />
              <rect x="665" y="56" width="62" height="18" fill="#0b1519" />
              <rect x="705" y="18" width="22" height="24" fill="#ff6b22" />
              {/* Hull */}
              <path d="M35 144 H875 L825 224 H115 L35 144 Z" fill="#122027" />
              <path d="M85 196 H842 L825 224 H115 L85 196 Z" fill="#ff6b22" />
              <text
                x="420"
                y="180"
                textAnchor="middle"
                fill="#f5f3ec"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="24"
                letterSpacing="7"
              >
                MV KUNTIX HORIZON
              </text>
            </svg>
          </div>
        </section>
      </div>
    </>
  );
}
