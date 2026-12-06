import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, TradeOrder } from '../types/commerce';
import {
  clampInteger,
  isValidCorporateEmail,
  sanitizeFilename,
  sanitizeSingleLine,
} from '../utils/validation';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onCompleteOrder: (order: TradeOrder) => void;
}

export function CheckoutModal({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
}: CheckoutModalProps) {
  const [step, setStep] = useState<'cart' | 'shipping' | 'receipt'>('cart');
  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [incoterm, setIncoterm] = useState<'FOB' | 'CIF' | 'DDP'>('CIF');
  const [paymentMethod, setPaymentMethod] = useState<'Escrow Wire' | 'Letter of Credit' | 'Trade Card'>('Escrow Wire');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<TradeOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStep('cart');
        setConfirmedOrder(null);
        setFormError('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.unitPrice * item.quantity,
    0
  );
  const freightFee = items.length > 0 ? Math.round(subtotal * 0.045 + 480) : 0;
  const total = subtotal + freightFee;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const safeCompany = sanitizeSingleLine(company, 140);
    const safeContact = sanitizeSingleLine(contactName, 100);
    const safeEmail = sanitizeSingleLine(email, 254);
    const safeDestination = sanitizeSingleLine(destination, 160);

    if (!safeCompany || !safeContact || !safeDestination) {
      setFormError('Complete all required shipping and company fields.');
      return;
    }
    if (!isValidCorporateEmail(safeEmail)) {
      setFormError('Enter a valid corporate email address.');
      return;
    }
    setFormError('');

    const order: TradeOrder = {
      orderNumber: `KX-PO-${Math.floor(104000 + Math.random() * 890000)}`,
      createdAt: new Date().toUTCString(),
      company: safeCompany,
      contactName: safeContact,
      email: safeEmail,
      destination: safeDestination,
      incoterm,
      paymentMethod,
      items: [...items],
      subtotal,
      freightFee,
      total,
    };

    setConfirmedOrder(order);
    onCompleteOrder(order);
    setStep('receipt');
  };

  const downloadReceipt = () => {
    if (!confirmedOrder) return;
    const text = [
      'KUNTIX LTD — DIRECT GLOBAL COMMERCE',
      `Purchase Order: ${sanitizeSingleLine(confirmedOrder.orderNumber, 40)}`,
      `Date: ${sanitizeSingleLine(confirmedOrder.createdAt, 64)}`,
      `Buyer Company: ${sanitizeSingleLine(confirmedOrder.company, 140)}`,
      `Contact: ${sanitizeSingleLine(confirmedOrder.contactName, 100)} (${sanitizeSingleLine(confirmedOrder.email, 254)})`,
      `Destination: ${sanitizeSingleLine(confirmedOrder.destination, 160)}`,
      `Incoterm: ${sanitizeSingleLine(confirmedOrder.incoterm, 16)} | Settlement: ${sanitizeSingleLine(confirmedOrder.paymentMethod, 32)}`,
      '--------------------------------------------------',
      ...confirmedOrder.items.map(
        (i) =>
          `${sanitizeSingleLine(i.product.sku, 32)} | ${sanitizeSingleLine(i.product.name, 120)} | Qty: ${i.quantity} x $${i.product.unitPrice} = $${(
            i.quantity * i.product.unitPrice
          ).toLocaleString()}`
      ),
      '--------------------------------------------------',
      `Subtotal: $${confirmedOrder.subtotal.toLocaleString()}`,
      `Estimated Multimodal Freight & Customs: $${confirmedOrder.freightFee.toLocaleString()}`,
      `Total Escrow Allocation: $${confirmedOrder.total.toLocaleString()} USD`,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFilename(confirmedOrder.orderNumber, 'kuntix-po')}.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetAndClose = () => {
    setStep('cart');
    setFormError('');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Quote Cart and Settlement"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="modalbox">
        <div className="modalhead">
          <div>
            <div className="eyebrow" style={{ color: '#c94e12' }}>
              KUNTIX Escrow Checkout
            </div>
            <h2 className="text-2xl font-bold tracking-tight mt-1">
              {step === 'cart' && 'Quote Cart & Allocation'}
              {step === 'shipping' && 'Corridor & Settlement Details'}
              {step === 'receipt' && 'Purchase Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            className="close"
            onClick={resetAndClose}
            aria-label="Close modal"
          >
            <X size={24} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-6 font-mono-num text-[11px] border-b border-black/10 pb-3">
          <span className={step === 'cart' ? 'text-[#c94e12] font-bold' : 'text-neutral-500'}>
            01. Cart Review
          </span>
          <span
            className={
              step === 'shipping'
                ? 'text-[#c94e12] font-bold'
                : step === 'receipt'
                  ? 'text-neutral-900 font-semibold'
                  : 'text-neutral-400'
            }
          >
            02. Incoterms &amp; Escrow
          </span>
          <span className={step === 'receipt' ? 'text-[#c94e12] font-bold' : 'text-neutral-400'}>
            03. PO Confirmation
          </span>
        </div>

        {step === 'cart' && (
          <>
            {items.length === 0 ? (
              <div className="py-12 px-4 text-center border border-dashed border-black/20 bg-white">
                <p className="text-sm text-neutral-600 mb-4">
                  Your quote cart is currently empty. Add MOQ units from the Marketplace to initiate
                  escrow allocation.
                </p>
                <button type="button" className="btn dark" onClick={resetAndClose}>
                  Browse Marketplace
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-black/10 border-y border-black/10 bg-white px-4">
                  {items.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="min-w-[200px] flex-1">
                        <div className="font-mono-num text-[11px] text-neutral-500">
                          {product.sku} · {product.origin}
                        </div>
                        <div className="font-semibold text-sm text-neutral-900">
                          {product.name}
                        </div>
                        <div className="font-mono-num text-xs text-[#c94e12] mt-1">
                          ${product.unitPrice.toLocaleString()} / {product.unit} (MOQ {product.moq})
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-black/20 hover:bg-black/5"
                          onClick={() =>
                            onUpdateQty(product.id, Math.max(product.moq, quantity - 10))
                          }
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          min={product.moq}
                          max={100000}
                          value={quantity}
                          onChange={(e) =>
                            onUpdateQty(
                              product.id,
                              clampInteger(e.target.value, product.moq, 100000, product.moq)
                            )
                          }
                          className="w-20 text-center p-2 border border-black/20 font-mono-num text-xs bg-white"
                          aria-label="Quantity"
                        />
                        <button
                          type="button"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-black/20 hover:bg-black/5"
                          onClick={() => onUpdateQty(product.id, quantity + 10)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center text-red-700 hover:bg-red-50"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-[#11181c] text-white p-4 mt-5">
                  <div className="flex justify-between text-xs font-mono-num text-neutral-300">
                    <span>Goods Subtotal</span>
                    <span>${subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono-num text-neutral-300 mt-1.5">
                    <span>Est. Multimodal Freight &amp; Customs</span>
                    <span>${freightFee.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-baseline mt-3 pt-3 border-t border-white/15">
                    <span className="text-xs font-mono-num">Total Escrow Allocation</span>
                    <strong className="font-mono-num text-lg text-[#ff6b22]">
                      ${total.toLocaleString()} USD
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn orange w-full mt-4"
                  onClick={() => setStep('shipping')}
                >
                  Continue to Incoterms &amp; Settlement
                </button>
              </>
            )}
          </>
        )}

        {step === 'shipping' && (
          <form onSubmit={handlePlaceOrder} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-company"
                  className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-1"
                >
                  Buyer Company Legal Name
                </label>
                <input
                  id="co-company"
                  type="text"
                  required
                  maxLength={140}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full p-2.5 border border-black/20 bg-white text-sm text-neutral-900"
                />
              </div>
              <div>
                <label
                  htmlFor="co-contact"
                  className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-1"
                >
                  Procurement Contact
                </label>
                <input
                  id="co-contact"
                  type="text"
                  required
                  maxLength={100}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full p-2.5 border border-black/20 bg-white text-sm text-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-email"
                  className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-1"
                >
                  Corporate Email
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 border border-black/20 bg-white text-sm text-neutral-900"
                />
              </div>
              <div>
                <label
                  htmlFor="co-incoterm"
                  className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-1"
                >
                  Incoterms 2020
                </label>
                <select
                  id="co-incoterm"
                  value={incoterm}
                  onChange={(e) => setIncoterm(e.target.value as 'FOB' | 'CIF' | 'DDP')}
                  className="w-full p-2.5 border border-black/20 bg-white text-sm text-neutral-900"
                >
                  <option value="FOB">FOB — Free On Board</option>
                  <option value="CIF">CIF — Cost, Insurance &amp; Freight</option>
                  <option value="DDP">DDP — Delivered Duty Paid</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="co-dest"
                className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-1"
              >
                Destination Port / Warehouse
              </label>
              <input
                id="co-dest"
                type="text"
                required
                maxLength={160}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full p-2.5 border border-black/20 bg-white text-sm text-neutral-900"
              />
            </div>

            <div>
              <div className="block font-mono-num text-[11px] uppercase text-neutral-600 mb-2">
                Settlement Method
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['Escrow Wire', 'Letter of Credit', 'Trade Card'] as const).map((method) => (
                  <label
                    key={method}
                    className={`flex items-center gap-2 p-3 border text-xs font-mono-num cursor-pointer transition-colors ${
                      paymentMethod === method
                        ? 'border-[#ff6b22] bg-[#ff6b22]/10 font-semibold text-neutral-900'
                        : 'border-black/20 bg-white text-neutral-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      className="accent-[#ff6b22]"
                    />
                    <span>{method}</span>
                  </label>
                ))}
              </div>
            </div>

            {formError && (
              <p className="text-xs font-mono-num text-red-700" role="alert">
                {formError}
              </p>
            )}

            <div className="bg-[#11181c] text-white p-4">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-mono-num">
                  Total Protected Escrow ({incoterm})
                </span>
                <strong className="font-mono-num text-lg text-[#ff6b22]">
                  ${total.toLocaleString()} USD
                </strong>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                className="btn !text-neutral-800 !border-black/25 flex-1"
                onClick={() => {
                  setFormError('');
                  setStep('cart');
                }}
              >
                Back to Cart
              </button>
              <button type="submit" className="btn orange flex-[2]">
                Confirm Purchase Order
              </button>
            </div>
          </form>
        )}

        {step === 'receipt' && confirmedOrder && (
          <div>
            <div className="w-12 h-12 rounded-full bg-[#16835c] text-white flex items-center justify-center mb-4">
              <Check size={24} />
            </div>
            <h3 className="text-xl font-bold">Escrow Allocation Issued</h3>
            <p className="text-sm text-neutral-600 mt-1">
              Purchase Order <strong className="font-mono-num">{confirmedOrder.orderNumber}</strong>{' '}
              has been logged to the KUNTIX Trade Ledger for {confirmedOrder.company}.
            </p>

            <div className="bg-white border border-black/15 p-4 mt-4 font-mono-num text-xs space-y-2">
              <div className="flex justify-between gap-4">
                <span className="text-neutral-500">Destination</span>
                <span className="text-right">{confirmedOrder.destination}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-500">Incoterm / Settlement</span>
                <span className="text-right">
                  {confirmedOrder.incoterm} · {confirmedOrder.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-black/10">
                <span>Total Committed</span>
                <span className="text-[#c94e12]">${confirmedOrder.total.toLocaleString()} USD</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              <button type="button" className="btn dark flex-1" onClick={downloadReceipt}>
                Download PO Receipt
              </button>
              <button type="button" className="btn orange flex-1" onClick={resetAndClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
