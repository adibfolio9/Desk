import { useState, type FormEvent } from 'react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { DESK_SPECS } from '../content';

export interface CartItem {
  id: string;
  name: string;
  variant: string;
  qty: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter your name and a valid email address.');
      return;
    }
    setErrorMsg(null);
    setSubmitted(true);
    onClearCart();
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setErrorMsg(null);
    setName('');
    setEmail('');
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 ui-fade ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      {/* Dim backdrop */}
      <button
        type="button"
        aria-label="Close cart"
        onClick={handleResetAndClose}
        className="absolute inset-0 h-full w-full bg-black/65"
      />

      {/* Drawer panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col border-l border-white/12 bg-[#0c0d10] shadow-2xl ui-fade ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#f4f4f2]" />
            <h2 className="text-[15px] font-semibold text-[#f4f4f2]">
              Cart {totalQty > 0 ? `(${totalQty})` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close cart drawer"
            className="inline-flex h-8 w-8 items-center justify-center border border-white/15 text-[#b4b7be] hover:border-white/40 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="thin-scroll flex-1 overflow-y-auto px-6 py-5">
          {submitted ? (
            <div className="flex flex-col items-start space-y-4 py-8">
              <div className="inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-white/10 text-white">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-[#f4f4f2]">Request received</h3>
              <p className="text-[14px] leading-[1.6] text-[#a8abb2]">
                Thank you, {name.trim()}. Our showroom team will follow up at{' '}
                <span className="text-[#f4f4f2]">{email.trim()}</span> with pricing and delivery
                availability.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-2 bg-[#f4f4f2] px-5 py-2.5 text-[12.5px] font-medium text-[#090a0c] hover:bg-white transition-colors"
              >
                Continue Exploring
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center">
              <ShoppingBag className="h-7 w-7 text-white/25" />
              <p className="text-[14px] font-medium text-[#d6d8dd]">Your cart is empty</p>
              <p className="max-w-[26ch] text-[12.5px] text-[#8d929b]">
                Add the {DESK_SPECS.brand} gaming desk from the showroom page to request an order.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-white/10">
                {items.map((item) => (
                  <li key={item.id} className="space-y-3 py-4 first:pt-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-medium text-[#f4f4f2]">{item.name}</p>
                        <p className="mt-0.5 text-[12px] text-[#9ea2aa]">{item.variant}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-[#8d929b] hover:text-white transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-white/15">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#d6d8dd] hover:bg-white/10"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[34px] text-center font-mono-tech text-[12.5px] text-[#f4f4f2]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label="Increase quantity"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#d6d8dd] hover:bg-white/10"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono-tech text-[11.5px] text-[#9ea2aa]">
                        Price on request
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Included components summary */}
              <div className="border-t border-white/10 pt-4 text-[12px] text-[#9ea2aa]">
                <p className="mb-2 font-mono-tech text-[10.5px] text-[#c9cbd1]">
                  Included with every desk
                </p>
                <p className="leading-[1.6]">
                  Single motor frame (73–118 cm) · 160 × 60/75 cm carbon-fibre desktop · Wireless
                  charging & USB-A · Digital controller with memory presets · Headphone hook & cup
                  holder
                </p>
              </div>

              {/* Order Inquiry Form */}
              <form onSubmit={handleSubmit} className="space-y-3 border-t border-white/10 pt-5">
                <p className="text-[13px] font-medium text-[#f4f4f2]">Request pricing & delivery</p>
                <div>
                  <label htmlFor="cart-name" className="mb-1 block text-[11.5px] text-[#9ea2aa]">
                    Full name
                  </label>
                  <input
                    id="cart-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-white/15 bg-[#13151a] px-3 py-2 text-[13px] text-[#f4f4f2] placeholder:text-[#666b75] focus:border-white/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cart-email" className="mb-1 block text-[11.5px] text-[#9ea2aa]">
                    Email address
                  </label>
                  <input
                    id="cart-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-white/15 bg-[#13151a] px-3 py-2 text-[13px] text-[#f4f4f2] placeholder:text-[#666b75] focus:border-white/50 focus:outline-none"
                  />
                </div>
                {errorMsg && <p className="text-[12px] text-[#ef4444]">{errorMsg}</p>}
                <button
                  type="submit"
                  className="w-full bg-[#f4f4f2] py-2.5 text-[13px] font-medium text-[#090a0c] hover:bg-white transition-colors"
                >
                  Submit Order Request ({totalQty})
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
