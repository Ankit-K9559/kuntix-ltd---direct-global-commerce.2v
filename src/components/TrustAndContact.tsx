import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { FAQ_ITEMS, TESTIMONIALS } from '../data/mockCommerce';
import {
  isValidCorporateEmail,
  sanitizeMultiline,
  sanitizeSingleLine,
} from '../utils/validation';

interface TrustAndContactProps {
  prefillSku?: string;
  onSubmitRfq: (payload: {
    name: string;
    company: string;
    email: string;
    corridor: string;
    details: string;
  }) => void;
}

const ALLOWED_CORRIDORS = new Set([
  'Asia → Europe (Ocean FCL)',
  'Asia → North America (Air/Ocean)',
  'Intra-Europe (Land Linehaul)',
  'Middle East Hub (Dubai Jebel Ali)',
]);

export function TrustAndContact({ prefillSku, onSubmitRfq }: TrustAndContactProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [corridor, setCorridor] = useState('Asia → Europe (Ocean FCL)');
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const lastSubmittedAtRef = useRef<number>(0);

  useEffect(() => {
    if (prefillSku) {
      setDetails(
        sanitizeMultiline(
          `Requesting custom volume pricing and lead-time schedule for ${prefillSku}.`,
          1200
        )
      );
      setSubmitted(false);
    }
  }, [prefillSku]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim().length > 0) {
      return;
    }

    const now = Date.now();
    if (now - lastSubmittedAtRef.current < 5000) {
      setFormError('Please wait a few seconds before submitting another quote request.');
      return;
    }

    const safeName = sanitizeSingleLine(name, 100);
    const safeCompany = sanitizeSingleLine(company, 140);
    const safeEmail = sanitizeSingleLine(email, 254);
    const safeDetails = sanitizeMultiline(details, 1200);
    const safeCorridor = ALLOWED_CORRIDORS.has(corridor)
      ? corridor
      : 'Asia → Europe (Ocean FCL)';

    if (!safeName || !safeCompany || !safeDetails) {
      setFormError('Complete all required fields with valid text.');
      return;
    }
    if (!isValidCorporateEmail(safeEmail)) {
      setFormError('Enter a valid work email address.');
      return;
    }

    setFormError('');
    lastSubmittedAtRef.current = now;
    onSubmitRfq({
      name: safeName,
      company: safeCompany,
      email: safeEmail,
      corridor: safeCorridor,
      details: safeDetails,
    });
    setSubmitted(true);
    setName('');
    setCompany('');
    setEmail('');
    setDetails('');
  };

  return (
    <>
      <section className="testimonials">
        <div className="test-head">
          <div>
            <div className="eyebrow">Verified Trade Partners</div>
            <h2>
              Global <em>Proof.</em>
            </h2>
          </div>
          <p>
            Supply chain directors, industrial wholesalers, and export plants rely on KUNTIX for
            predictable landed costs and escrow certainty.
          </p>
        </div>

        <div className="quotes">
          {TESTIMONIALS.map((item) => (
            <blockquote key={item.author} className="quote">
              <p>&ldquo;{item.quote}&rdquo;</p>
              <footer>
                <div className="font-semibold text-sm text-neutral-900">{item.author}</div>
                <small>{item.role}</small>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="faq">
        <div className="eyebrow">Compliance &amp; Operations</div>
        <h2>
          Trade <em>Questions.</em>
        </h2>

        <div className="faq-grid">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className={`faq-item ${isOpen ? 'open' : ''}`}>
                <button
                  type="button"
                  className="faq-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                >
                  <span>{item.q}</span>
                  <Plus
                    size={20}
                    className={`shrink-0 text-[#ff6b22] transition-transform duration-200 ${
                      isOpen ? 'rotate-45' : ''
                    }`}
                  />
                </button>
                <div className="faq-a">{item.a}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section id="contact" className="contact">
        <div className="contact-grid">
          <div className="contact-copy">
            <div className="eyebrow" style={{ color: '#11181c' }}>
              Direct Sourcing Desk
            </div>
            <h2>
              Move Your
              <br />
              Next <em>Container.</em>
            </h2>
            <p>
              Submit target unit quantities, destination ports, or CAD requirements. Our London,
              Shenzhen, and Rotterdam trade desks return landed quotes within 24 hours.
            </p>
            <a href="mailto:trade@kuntix.ltd" className="contact-email">
              trade@kuntix.ltd
            </a>
          </div>

          <div className="quote-form">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 size={40} className="mx-auto text-[#5fd19a]" />
                <h3 className="text-xl font-bold text-white">RFQ Dispatched to Trade Desk</h3>
                <p className="text-sm text-neutral-300 max-w-sm mx-auto">
                  Your specification has also been logged into the KUNTIX Trade Portal RFQ inbox.
                </p>
                <button
                  type="button"
                  className="btn orange mt-2"
                  onClick={() => setSubmitted(false)}
                >
                  Submit Another Quote
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <h3>Request Direct Quote</h3>
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '-9999px',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                  }}
                >
                  <label htmlFor="rfq-company-fax">Leave empty</label>
                  <input
                    id="rfq-company-fax"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                <div className="quote-form-grid">
                  <div className="quote-field">
                    <label htmlFor="rfq-name" className="quote-label">
                      Full Name
                    </label>
                    <input
                      id="rfq-name"
                      type="text"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="quote-field">
                    <label htmlFor="rfq-company" className="quote-label">
                      Company / Legal Entity
                    </label>
                    <input
                      id="rfq-company"
                      type="text"
                      required
                      maxLength={140}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                    />
                  </div>
                  <div className="quote-field">
                    <label htmlFor="rfq-email" className="quote-label">
                      Work Email
                    </label>
                    <input
                      id="rfq-email"
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="quote-field">
                    <label htmlFor="rfq-corridor" className="quote-label">
                      Freight Corridor
                    </label>
                    <select
                      id="rfq-corridor"
                      value={corridor}
                      onChange={(e) => setCorridor(e.target.value)}
                    >
                      <option value="Asia → Europe (Ocean FCL)">Asia → Europe (Ocean FCL)</option>
                      <option value="Asia → North America (Air/Ocean)">
                        Asia → North America (Air/Ocean)
                      </option>
                      <option value="Intra-Europe (Land Linehaul)">
                        Intra-Europe (Land Linehaul)
                      </option>
                      <option value="Middle East Hub (Dubai Jebel Ali)">
                        Middle East Hub (Dubai Jebel Ali)
                      </option>
                    </select>
                  </div>
                  <div className="quote-field full">
                    <label htmlFor="rfq-details" className="quote-label">
                      Product Specs, Target MOQ &amp; Destination Port
                    </label>
                    <textarea
                      id="rfq-details"
                      required
                      maxLength={1200}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                    />
                  </div>
                </div>
                {formError && (
                  <p className="text-xs font-mono-num text-[#ff8e62] mt-3" role="alert">
                    {formError}
                  </p>
                )}
                <button type="submit" className="btn orange w-full mt-3">
                  Send Specification to Trade Desk
                </button>
                <p className="form-note">
                  Protected by mutual NDA upon submission. Quotes include factory verification and
                  customs clearance estimates.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
