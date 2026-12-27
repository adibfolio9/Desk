import { useEffect, useState, type FormEvent } from 'react';
import { Check, Lock, LogOut, Minus, Plus, ShoppingBag, Trash2, User, X } from 'lucide-react';
import { DESK_SPECS } from '../content';
import { LIMITS, saveOrderToFirestore } from '../firebase';
import type { AuthUser } from './PipLoginModal';

export interface CartItem {
  id: string;
  name: string;
  variant: string;
  qty: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  user: AuthUser | null;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onRequestLogin: () => void;
  onSignOut: () => void;
}

const ORDERS_STORAGE_KEY = 'greensoul-orders-v1';

export function CartDrawer({
  open,
  items,
  user,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onRequestLogin,
  onSignOut,
}: CartDrawerProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [note, setNote] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [savedToCloud, setSavedToCloud] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [confirmedName, setConfirmedName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user]);

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!user) {
      onRequestLogin();
      return;
    }
    const trimmedName = name.trim().slice(0, LIMITS.recipientNameMax);
    if (!trimmedName) {
      setErrorMsg('Please enter the recipient name for delivery.');
      return;
    }
    const trimmedNote = note.trim().slice(0, LIMITS.noteMax);
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (user.provider === 'google' && user.uid) {
        const saved = await saveOrderToFirestore({
          recipientName: trimmedName,
          note: trimmedNote,
          items,
        });
        setSavedToCloud(true);
        setConfirmedName(saved.recipientName);
        setConfirmedEmail(saved.userEmail);
        setOrderId(saved.orderId);
      } else {
        const newOrderId = `GS-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        try {
          const existing = JSON.parse(window.localStorage.getItem(ORDERS_STORAGE_KEY) || '[]');
          const list = Array.isArray(existing) ? existing : [];
          list.unshift({
            id: newOrderId,
            userEmail: user.email,
            recipientName: trimmedName,
            note: trimmedNote,
            items,
            createdAt: new Date().toISOString(),
          });
          window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
        } catch {
          // ignore storage quota errors
        }
        setSavedToCloud(false);
        setConfirmedName(trimmedName);
        setConfirmedEmail(user.email);
        setOrderId(newOrderId);
      }
      setNote('');
      onClearCart();
    } catch {
      setErrorMsg('Could not save your order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setOrderId(null);
    setSavedToCloud(false);
    setErrorMsg(null);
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
            <h2 className="text-[16px] tracking-[0.01em] text-[#f4f4f2]">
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

        {/* Signed-in Account Bar */}
        {user && (
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-6 py-2.5 text-[12px]">
            <div className="flex min-w-0 items-center gap-2 text-[#d6d8dd]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-4 w-4 shrink-0 rounded-full object-cover"
                />
              ) : (
                <User className="h-3.5 w-3.5 shrink-0 text-[#8ff0c2]" />
              )}
              <span className="truncate font-mono-tech text-[11px]">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#9ea2aa] hover:text-white transition-colors"
            >
              <LogOut className="h-3 w-3" />
              Sign out
            </button>
          </div>
        )}

        {/* Body */}
        <div className="thin-scroll flex-1 overflow-y-auto px-6 py-5">
          {orderId ? (
            <div className="flex flex-col items-start space-y-4 py-8">
              <div className="inline-flex h-10 w-10 items-center justify-center border border-[#8ff0c2]/40 bg-[#8ff0c2]/12 text-[#8ff0c2]">
                <Check className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="font-mono-tech text-[11px] tracking-[0.12em] text-[#8ff0c2] uppercase">
                  Order #{orderId}
                </p>
                <h3 className="text-[22px] text-[#f4f4f2]">Order placed</h3>
              </div>
              <p className="text-[13.5px] leading-[1.6] text-[#a8abb2]">
                Thank you, {confirmedName}. Your order request has been{' '}
                {savedToCloud ? 'saved to your Google account' : 'saved in this preview'} under{' '}
                <span className="text-[#f4f4f2]">{confirmedEmail}</span>. Our showroom team will
                follow up with pricing and delivery confirmation.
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
                Add the {DESK_SPECS.brand} gaming desk from the showroom page to place an order.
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
                  charging &amp; USB-A · Digital controller with memory presets · Headphone hook
                  &amp; cup holder
                </p>
              </div>

              {/* Login Gate vs Authenticated Checkout Form */}
              {!user ? (
                <div className="space-y-3.5 border border-white/15 bg-white/[0.03] p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border border-white/18 bg-white/[0.06] text-[#f4f4f2]">
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[13.5px] font-medium text-[#f4f4f2]">
                        Sign in to place your order
                      </p>
                      <p className="text-[12px] leading-[1.5] text-[#9ea2aa]">
                        Log in with your account to confirm delivery details and submit your{' '}
                        {totalQty} {totalQty === 1 ? 'item' : 'items'}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestLogin}
                    className="w-full bg-[#f4f4f2] py-2.5 text-[13px] font-medium text-[#090a0c] hover:bg-white transition-colors"
                  >
                    Sign in &amp; Checkout ({totalQty})
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3 border-t border-white/10 pt-5">
                  <p className="text-[13px] font-medium text-[#f4f4f2]">Confirm &amp; place order</p>
                  <div>
                    <label htmlFor="cart-name" className="mb-1 block text-[11.5px] text-[#9ea2aa]">
                      Recipient name
                    </label>
                    <input
                      id="cart-name"
                      type="text"
                      maxLength={LIMITS.recipientNameMax}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full border border-white/15 bg-[#13151a] px-3 py-2 text-[13px] text-[#f4f4f2] placeholder:text-[#666b75] focus:border-white/50 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cart-note" className="mb-1 block text-[11.5px] text-[#9ea2aa]">
                      Delivery note (optional)
                    </label>
                    <input
                      id="cart-note"
                      type="text"
                      maxLength={LIMITS.noteMax}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Preferred call time or city"
                      className="w-full border border-white/15 bg-[#13151a] px-3 py-2 text-[13px] text-[#f4f4f2] placeholder:text-[#666b75] focus:border-white/50 focus:outline-none"
                    />
                  </div>
                  {errorMsg && <p className="text-[12px] text-[#ef4444]">{errorMsg}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#f4f4f2] py-2.5 text-[13px] font-medium text-[#090a0c] hover:bg-white transition-colors disabled:opacity-65"
                  >
                    {submitting ? 'Placing Order…' : `Place Order (${totalQty})`}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
