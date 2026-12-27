import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { DESK_SPECS } from '../content';
import { PIP_SCREEN, drawPipLED, pipBitmap, pipFree, type PipExpr } from '../lib/pipLed';
import { L, TAU, cl, sm } from '../lib/pipMath';

export interface AuthUser {
  uid?: string;
  name: string;
  email: string;
  photoURL?: string;
  provider?: 'google' | 'demo';
  signedInAt: string;
}

interface PipLoginModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RED_GLOW = 'radial-gradient(circle at 36% 32%,#fff1ef 0 16%,#ff7a6e 52%,#e5484d 100%)';
const RED_HALO = 'radial-gradient(circle,rgba(255,110,100,.55),rgba(255,110,100,0) 70%)';
const GREEN_GLOW = 'radial-gradient(circle at 36% 32%,#f2fff9 0 16%,#8ff0c2 52%,#3fbf86 100%)';
const GREEN_HALO = 'radial-gradient(circle,rgba(143,240,194,.55),rgba(143,240,194,0) 70%)';

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Guest';
  const clean = local.replace(/[._-]+/g, ' ').trim();
  return clean
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function PipLoginModal({ open, reason, onClose, onSuccess }: PipLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'checking' | 'welcome'>('idle');
  const [authSource, setAuthSource] = useState<'google' | 'demo' | null>(null);
  const [welcomeOverride, setWelcomeOverride] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [hoverButton, setHoverButton] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const pipRef = useRef<HTMLDivElement | null>(null);
  const antennaRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const earLRef = useRef<HTMLSpanElement | null>(null);
  const earRRef = useRef<HTMLSpanElement | null>(null);
  const handLRef = useRef<HTMLDivElement | null>(null);
  const handRRef = useRef<HTMLDivElement | null>(null);
  const ledRef = useRef<HTMLCanvasElement | null>(null);
  const ledGlowRef = useRef<HTMLCanvasElement | null>(null);
  const emailWrapRef = useRef<HTMLDivElement | null>(null);

  // Live animation state kept inside ref so 60fps loop causes zero React re-renders
  const stateRef = useRef({
    px: 0,
    py: 0,
    lastInput: 0,
    typingAt: -9,
    errAt: -9,
    tapAt: -9,
    expr: 'idle' as PipExpr,
    prevExpr: 'idle' as PipExpr,
    exprAt: 0,
    emailLen: 0,
    focused: null as 'email' | 'password' | null,
    hoverBtn: false,
    showPw: false,
    phase: 'idle' as 'idle' | 'checking' | 'welcome',
  });

  stateRef.current.emailLen = email.length;
  stateRef.current.focused = focusedField;
  stateRef.current.hoverBtn = hoverButton;
  stateRef.current.showPw = showPassword;
  stateRef.current.phase = phase;

  const welcomeName = welcomeOverride || nameFromEmail(email).split(' ')[0] || 'Guest';

  useEffect(() => {
    if (!open) return;
    setPhase('idle');
    setAuthSource(null);
    setWelcomeOverride(null);
    setErrorMsg(null);
    setGoogleError(null);
    setShowPassword(false);
    setHoverButton(false);
    const nowSec = performance.now() / 1000;
    stateRef.current.lastInput = nowSec;
    stateRef.current.errAt = -9;
    stateRef.current.tapAt = -9;
    stateRef.current.expr = 'idle';
    stateRef.current.prevExpr = 'idle';
    stateRef.current.exprAt = nowSec;
  }, [open]);

  // Escape closes cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Real-time 60fps Pip LED matrix, gaze tracking, hands, antenna lag & squash/jump
  useEffect(() => {
    if (!open) return;
    const ledCanvas = ledRef.current;
    const glowCanvas = ledGlowRef.current;
    const ledCtx = ledCanvas?.getContext('2d');
    const glowCtx = glowCanvas?.getContext('2d');
    if (!ledCtx || !glowCtx) return;

    const onMove = (e: PointerEvent) => {
      stateRef.current.px = e.clientX;
      stateRef.current.py = e.clientY;
      stateRef.current.lastInput = performance.now() / 1000;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    const tick = (nowMs: number) => {
      const n = nowMs / 1000;
      const st = stateRef.current;

      // Gaze relative to Pip's head center in screen coordinates
      let gx = 0;
      let gy = 0;
      const pipRect = pipRef.current?.getBoundingClientRect();
      const eyeCx = pipRect ? pipRect.left + pipRect.width * 0.5 : window.innerWidth * 0.5;
      const eyeCy = pipRect ? pipRect.top + pipRect.height * 0.48 : window.innerHeight * 0.35;
      const dx = st.px - eyeCx;
      const dy = st.py - eyeCy;
      const d = Math.hypot(dx, dy);

      if (st.focused === 'email' && n - st.typingAt < 1.35) {
        gx = -2 + Math.min(1, st.emailLen / 16) * 3.4;
        gy = 2;
      } else if (st.px || st.py) {
        gx = (dx / Math.max(d, 1)) * Math.min(1, d / 220) * 2.4;
        gy = (dy / Math.max(d, 1)) * Math.min(1, d / 220) * 2.4;
      }

      const errElapsed = n - st.errAt;
      const hasError = errElapsed >= 0 && errElapsed < 1.9;
      const cover = st.focused === 'password' && st.phase === 'idle';
      const peek = cover && st.showPw;

      const want: PipExpr =
        st.phase === 'checking'
          ? 'load'
          : st.phase === 'welcome'
            ? 'heart'
            : hasError
              ? 'cross'
              : cover
                ? 'shy'
                : st.focused === 'email' && n - st.typingAt < 1.35
                  ? 'read'
                  : st.hoverBtn
                    ? 'star'
                    : n - st.lastInput > 5.5
                      ? 'sleepy'
                      : Math.floor(n * 10) % 41 === 0
                        ? 'blink'
                        : 'idle';

      if (want !== st.expr) {
        st.prevExpr = st.expr;
        st.expr = want;
        st.exprAt = n;
      }

      const since = n - st.exprAt;
      const shift = (ex: PipExpr): [number, number] =>
        pipFree(ex) ? [Math.round(gx), Math.round(gy)] : [0, 0];

      const matA = pipBitmap(st.prevExpr, ...shift(st.prevExpr), n);
      let matB = pipBitmap(st.expr, ...shift(st.expr), n);

      // When user reveals password, Pip lifts one hand and peeks with one eye!
      if (peek) {
        const peekLeft = pipBitmap('idle', -1, 2, n, [1, 0]);
        const shyRight = pipBitmap('shy', 0, 0, n, [0, 1]);
        matB = matB.map((_, i) => Math.max(peekLeft[i], shyRight[i]));
      }

      drawPipLED(ledCtx, glowCtx, matA, matB, want === 'blink' ? 1 : cl(since / 0.34));

      // Body bob, lean, hop, shake, rise, jump & sleep sink
      let ty = 2 * Math.sin((n * TAU) / 2);
      let rot = Math.max(-1, Math.min(1, dx / 420)) * 5;
      let sx = 1;
      let sy = 1;

      if (st.hoverBtn && st.phase === 'idle') ty -= 12;
      if (st.phase === 'checking') {
        ty -= 12;
        rot += 3 * Math.sin(n * TAU * 1.4);
      }
      if (st.phase === 'welcome') {
        const u = Math.max(0, n - st.tapAt);
        let h = -12 - 30 * Math.sin(Math.PI * cl(u / 0.44));
        if (u > 0.44) h = -12 + 10 * Math.exp(-5 * (u - 0.44)) * Math.sin((u - 0.44) * 14);
        ty += h;
        const sq = u < 0.08 ? u / 0.08 : u > 0.42 && u < 0.54 ? 1 - (u - 0.42) / 0.12 : 0;
        sx = 1 + 0.05 * sq;
        sy = 1 - 0.05 * sq;
      }
      if (st.expr === 'sleepy') ty += 16 * sm(cl(since / 0.6));
      if (cover) ty += 7;
      if (n - st.typingAt < 0.15) ty -= 3;
      if (hasError && errElapsed < 1.1) {
        rot += 9 * Math.sin(errElapsed * TAU * 2.2) * Math.exp(-2.2 * errElapsed);
      }

      if (pipRef.current) {
        pipRef.current.style.transform = `translateY(${ty}px) rotate(${rot}deg) scale(${sx},${sy})`;
      }
      if (antennaRef.current) {
        antennaRef.current.style.transform = `rotate(${-rot * 1.45 + 2.2 * Math.sin((n * TAU) / 2 + 1)}deg)`;
      }

      // Field shake on invalid email
      if (emailWrapRef.current) {
        const sh =
          hasError && errElapsed < 0.6
            ? 7 * Math.sin(errElapsed * TAU * 6) * Math.exp(-5 * errElapsed)
            : 0;
        emailWrapRef.current.style.transform = `translateX(${sh}px)`;
      }

      // Antenna ball, halo & ear lights
      const greenActive = st.hoverBtn || st.phase === 'checking' || st.phase === 'welcome';
      const pulse = st.phase === 'checking' ? 0.6 + 0.4 * Math.sin(n * TAU * 2.4) : 1;
      const lightOpacity = hasError ? 1 : greenActive ? pulse : 0;

      if (glowRef.current) {
        glowRef.current.style.opacity = String(lightOpacity);
        glowRef.current.style.background = hasError ? RED_GLOW : GREEN_GLOW;
      }
      if (haloRef.current) {
        haloRef.current.style.opacity = String(lightOpacity * 0.9);
        haloRef.current.style.background = hasError ? RED_HALO : GREEN_HALO;
      }
      [earLRef.current, earRRef.current].forEach((ear) => {
        if (!ear) return;
        ear.style.opacity = String(lightOpacity);
        ear.style.background = hasError ? '#ff6b61' : '#8ff0c2';
      });

      // Hands rest on card top edge or spring up to cover Pip's LED screen
      if (handLRef.current && handRRef.current) {
        const kL = cover ? 1 : 0;
        const kR = cover ? (peek ? 0.45 : 1) : 0;
        handLRef.current.style.transform = `translate(${L(0, 34, kL)}px, ${L(0, -64, kL) + ty * kL}px) rotate(${14 * kL}deg) scale(${1 + 0.28 * kL})`;
        handRRef.current.style.transform = `translate(${L(0, -34, kR)}px, ${L(0, -64, kR) + ty * kR}px) rotate(${-14 * kR}deg) scale(${1 + 0.28 * kR})`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [open]);

  if (!open) return null;

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    stateRef.current.errAt = performance.now() / 1000;
  };

  const checkEmailOnBlur = () => {
    const trimmed = email.trim();
    if (trimmed && !EMAIL_OK.test(trimmed)) {
      triggerError('Add the domain');
    }
  };

  const handleGoogleSignIn = async () => {
    if (phase !== 'idle') return;
    setErrorMsg(null);
    setGoogleError(null);
    setFocusedField(null);
    setAuthSource('google');
    setPhase('checking');
    stateRef.current.lastInput = performance.now() / 1000;

    try {
      const fbUser = await signInWithGoogle();
      const displayName = fbUser.displayName || nameFromEmail(fbUser.email || 'guest@example.com');
      const firstName = displayName.split(' ')[0] || 'Friend';
      setWelcomeOverride(firstName);
      setPhase('welcome');
      stateRef.current.tapAt = performance.now() / 1000;

      const user: AuthUser = {
        uid: fbUser.uid,
        name: displayName,
        email: fbUser.email || '',
        photoURL: fbUser.photoURL || undefined,
        provider: 'google',
        signedInAt: new Date().toISOString(),
      };
      window.setTimeout(() => {
        onSuccess(user);
      }, 950);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      setPhase('idle');
      setAuthSource(null);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      const message =
        code === 'auth/popup-blocked'
          ? 'Popup blocked — allow popups for this site and try again.'
          : 'Could not sign in with Google. Please try again.';
      setGoogleError(message);
      stateRef.current.errAt = performance.now() / 1000;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phase !== 'idle') return;
    setGoogleError(null);
    const trimmedEmail = email.trim();
    if (!EMAIL_OK.test(trimmedEmail)) {
      triggerError(trimmedEmail ? 'Add the domain' : 'Enter your email');
      return;
    }
    if (password.trim().length < 4) {
      triggerError('Enter password (4+ chars)');
      return;
    }

    setErrorMsg(null);
    setFocusedField(null);
    setAuthSource('demo');
    setWelcomeOverride(null);
    setPhase('checking');
    stateRef.current.lastInput = performance.now() / 1000;

    window.setTimeout(() => {
      setPhase('welcome');
      stateRef.current.tapAt = performance.now() / 1000;
      const user: AuthUser = {
        name: nameFromEmail(trimmedEmail),
        email: trimmedEmail,
        provider: 'demo',
        signedInAt: new Date().toISOString(),
      };
      window.setTimeout(() => {
        onSuccess(user);
      }, 1150);
    }, 750);
  };

  const showEmailError = Boolean(errorMsg && (!EMAIL_OK.test(email.trim()) || errorMsg.includes('domain') || errorMsg.includes('email')));

  return (
    <div
      ref={wrapperRef}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#090a0c]/82 px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to place your order"
    >
      {/* Backdrop click to dismiss */}
      <button
        type="button"
        aria-label="Close sign in dialog"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      {/* Stage container holding Pip peeking over the #FBFAF8 card */}
      <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center pt-[124px]">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute right-0 top-[104px] z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#151515]/85 text-white/80 hover:bg-[#151515] hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* PIP ROBOT COMPANION (peeking behind the card's top edge) */}
        <div
          ref={pipRef}
          className="pointer-events-none absolute top-0 left-1/2 z-10 -ml-[86px] h-[160px] w-[172px] origin-bottom scale-[0.86] md:-ml-[92px] md:scale-[0.92]"
          aria-hidden="true"
        >
          {/* Ears */}
          <div className="absolute -left-[12px] top-[54px] h-[60px] w-[22px] rounded-[11px] bg-[linear-gradient(90deg,#cfcbc2_0%,#ebe8e2_55%,#f6f4f0_100%)]">
            <span className="absolute left-[6px] top-[24px] h-[12px] w-[6px] rounded-[3px] bg-[#bfbab0]" />
            <span
              ref={earLRef}
              className="absolute left-[6px] top-[24px] h-[12px] w-[6px] rounded-[3px] bg-[#8ff0c2] opacity-0 transition-opacity duration-200"
            />
          </div>
          <div className="absolute -right-[12px] top-[54px] h-[60px] w-[22px] -scale-x-100 rounded-[11px] bg-[linear-gradient(90deg,#cfcbc2_0%,#ebe8e2_55%,#f6f4f0_100%)]">
            <span className="absolute left-[6px] top-[24px] h-[12px] w-[6px] rounded-[3px] bg-[#bfbab0]" />
            <span
              ref={earRRef}
              className="absolute left-[6px] top-[24px] h-[12px] w-[6px] rounded-[3px] bg-[#8ff0c2] opacity-0 transition-opacity duration-200"
            />
          </div>

          {/* Antenna */}
          <div
            ref={antennaRef}
            className="absolute left-[96px] -top-[32px] h-[38px] w-[8px] origin-[4px_38px]"
          >
            <div className="absolute left-[2px] top-[6px] h-[34px] w-[4px] rounded-[2px] bg-[linear-gradient(90deg,#c9c5bc,#e4e1da_50%,#bdb8ae)]" />
            <div
              ref={haloRef}
              className="absolute -left-[23px] -top-[26px] h-[54px] w-[54px] rounded-full opacity-0 transition-opacity duration-200"
            />
            <div className="absolute -left-[7px] -top-[10px] h-[22px] w-[22px] rounded-full bg-[radial-gradient(circle_at_34%_30%,#fff_0_18%,#eeebe5_46%,#c8c3b9_100%)]" />
            <div
              ref={glowRef}
              className="absolute -left-[7px] -top-[10px] h-[22px] w-[22px] rounded-full opacity-0 transition-opacity duration-200"
            />
          </div>

          {/* Head & LED Screen */}
          <div className="relative h-[172px] w-[200px] -left-[14px] rounded-[74px] bg-[radial-gradient(140%_120%_at_30%_16%,#ffffff_0%,#f4f2ee_36%,#e2dfd8_78%,#d3cfc6_100%)] shadow-[inset_-12px_-16px_28px_rgba(70,60,40,0.12),inset_10px_12px_20px_rgba(255,255,255,0.95),inset_0_-2px_0_rgba(0,0,0,0.04)]">
            <div className="absolute left-[30px] top-[10px] h-[22px] w-[84px] rounded-full bg-[radial-gradient(ellipse,rgba(255,255,255,0.95),rgba(255,255,255,0)_70%)] blur-[2px]" />
            <div className="absolute left-[14px] top-[16px] h-[132px] w-[172px] rounded-[56px] bg-[linear-gradient(160deg,#2a2b2e,#111214_60%,#1c1d20)]" />
            <div className="absolute left-[18px] top-[20px] h-[124px] w-[164px] overflow-hidden rounded-[52px] bg-[radial-gradient(120%_120%_at_50%_40%,#121316_0%,#0a0a0b_70%)]">
              <canvas
                ref={ledGlowRef}
                width={PIP_SCREEN.w * PIP_SCREEN.dpr}
                height={PIP_SCREEN.h * PIP_SCREEN.dpr}
                className="absolute left-0 top-0 h-[124px] w-[164px] opacity-75 blur-[4px]"
              />
              <canvas
                ref={ledRef}
                width={PIP_SCREEN.w * PIP_SCREEN.dpr}
                height={PIP_SCREEN.h * PIP_SCREEN.dpr}
                className="absolute left-0 top-0 h-[124px] w-[164px]"
              />
              <div className="absolute inset-0 rounded-[52px] bg-[radial-gradient(120%_80%_at_30%_-10%,rgba(255,255,255,0.16),rgba(255,255,255,0)_45%),linear-gradient(0deg,rgba(255,255,255,0.04),rgba(255,255,255,0)_30%)]" />
              <div className="absolute left-[22px] top-[8px] h-[30px] w-[96px] -rotate-[8deg] rounded-full border-t-2 border-white/18" />
            </div>
          </div>
        </div>

        {/* Pip's Hands (resting on top edge of card; spring upward to cover eyes on password focus) */}
        <div
          ref={handLRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[112px] z-20 -ml-[82px] h-[28px] w-[42px] rounded-[14px] bg-[radial-gradient(130%_130%_at_30%_18%,#ffffff_0%,#f0eee9_45%,#d8d4cb_100%)] shadow-[inset_-3px_-5px_9px_rgba(70,60,40,0.13),inset_3px_3px_6px_rgba(255,255,255,0.9)] transition-transform duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)]"
        >
          <span className="absolute left-[13px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
          <span className="absolute left-[20px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
          <span className="absolute left-[27px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
        </div>
        <div
          ref={handRRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[112px] z-20 ml-[40px] h-[28px] w-[42px] rounded-[14px] bg-[radial-gradient(130%_130%_at_30%_18%,#ffffff_0%,#f0eee9_45%,#d8d4cb_100%)] shadow-[inset_-3px_-5px_9px_rgba(70,60,40,0.13),inset_3px_3px_6px_rgba(255,255,255,0.9)] transition-transform duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)]"
        >
          <span className="absolute left-[13px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
          <span className="absolute left-[20px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
          <span className="absolute left-[27px] top-[4px] h-[8px] w-[1.5px] rounded bg-black/10" />
        </div>

        {/* SIGN-IN CARD (#FBFAF8 warm gallery style matching Pip) */}
        <form
          onSubmit={handleSubmit}
          className="relative z-10 w-full rounded-[30px] border border-black/[0.06] bg-[#fbfaf8] p-7 text-[#151515] shadow-[0_32px_90px_rgba(0,0,0,0.55)] md:p-9"
          noValidate
        >
          <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[#8a877f] uppercase">
            {DESK_SPECS.brand} · Account
          </p>
          <h2 className="mt-2.5 text-[30px] leading-[1.08] tracking-[-0.01em] text-[#151515] md:text-[34px]">
            Welcome back
          </h2>
          {reason && (
            <p className="mt-1.5 text-[13px] text-[#6d6a62]">{reason}</p>
          )}

          <div className="mt-6 space-y-4">
            {/* Primary Google Sign-Up / Sign-In Button */}
            <button
              type="button"
              disabled={phase !== 'idle'}
              onClick={handleGoogleSignIn}
              onMouseEnter={() => {
                setHoverButton(true);
                stateRef.current.lastInput = performance.now() / 1000;
              }}
              onMouseLeave={() => setHoverButton(false)}
              className="flex h-[52px] w-full items-center justify-center gap-3 rounded-full border border-black/[0.12] bg-white px-5 text-[14.5px] font-medium text-[#151515] shadow-[0_2px_10px_rgba(0,0,0,0.04)] transition-all duration-150 hover:border-black/25 hover:bg-[#f7f6f3] active:scale-[0.985] disabled:cursor-default disabled:opacity-75"
            >
              {phase === 'checking' && authSource === 'google' ? (
                <span className="inline-flex items-center gap-2.5">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/15 border-t-[#151515]" />
                  Connecting to Google
                </span>
              ) : phase === 'welcome' && authSource === 'google' ? (
                <span>Welcome, {welcomeName}</span>
              ) : (
                <>
                  <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {googleError && (
              <p className="text-center text-[12px] font-medium text-[#d93f44]">{googleError}</p>
            )}

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-black/[0.08]" />
              <span className="font-mono-tech text-[10px] tracking-[0.14em] text-[#9a978f] uppercase">
                or
              </span>
              <span className="h-px flex-1 bg-black/[0.08]" />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {/* Email Pill Field */}
            <div
              ref={emailWrapRef}
              className={`relative flex h-[52px] items-center rounded-full border px-5 transition-colors ${
                showEmailError
                  ? 'border-[#e5484d] bg-[#fff0ef]'
                  : focusedField === 'email'
                    ? 'border-[#151515] bg-white'
                    : 'border-black/[0.08] bg-[#f1efeb]'
              }`}
            >
              <label
                htmlFor="pip-email"
                className="w-[82px] shrink-0 text-[13px] text-[#8a877f]"
              >
                Email
              </label>
              <input
                id="pip-email"
                type="email"
                autoComplete="email"
                value={email}
                onFocus={() => {
                  setFocusedField('email');
                  stateRef.current.lastInput = performance.now() / 1000;
                }}
                onBlur={() => {
                  setFocusedField(null);
                  checkEmailOnBlur();
                }}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                  const n = performance.now() / 1000;
                  stateRef.current.typingAt = n;
                  stateRef.current.lastInput = n;
                }}
                placeholder="you@example.com"
                disabled={phase !== 'idle'}
                className="w-full bg-transparent text-[15px] text-[#151515] placeholder:text-[#9a978f] focus:outline-none disabled:opacity-70"
              />
              {showEmailError && errorMsg && (
                <span className="ml-2 shrink-0 whitespace-nowrap text-[12px] font-medium text-[#d93f44]">
                  {errorMsg}
                </span>
              )}
            </div>

            {/* Password Pill Field */}
            <div
              className={`relative flex h-[52px] items-center rounded-full border px-5 transition-colors ${
                focusedField === 'password'
                  ? 'border-[#151515] bg-white'
                  : 'border-black/[0.08] bg-[#f1efeb]'
              }`}
            >
              <label
                htmlFor="pip-password"
                className="w-[82px] shrink-0 text-[13px] text-[#8a877f]"
              >
                Password
              </label>
              <input
                id="pip-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onFocus={() => {
                  setFocusedField('password');
                  stateRef.current.lastInput = performance.now() / 1000;
                }}
                onBlur={() => setFocusedField(null)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg && !showEmailError) setErrorMsg(null);
                  const n = performance.now() / 1000;
                  stateRef.current.typingAt = n;
                  stateRef.current.lastInput = n;
                }}
                placeholder="••••••••"
                disabled={phase !== 'idle'}
                className="w-full bg-transparent text-[15px] text-[#151515] placeholder:text-[#9a978f] focus:outline-none disabled:opacity-70"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword((prev) => !prev)}
                className="ml-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8a877f] hover:bg-black/5 hover:text-[#151515] transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && !showEmailError && (
            <p className="mt-2.5 pl-5 text-[12.5px] font-medium text-[#d93f44]">{errorMsg}</p>
          )}

          {/* Sign In Pill Button */}
          <button
            type="submit"
            disabled={phase !== 'idle'}
            onMouseEnter={() => {
              setHoverButton(true);
              stateRef.current.lastInput = performance.now() / 1000;
            }}
            onMouseLeave={() => setHoverButton(false)}
            className={`relative mt-5 flex h-[54px] w-full items-center justify-center rounded-full text-[15px] font-medium text-white transition-all duration-200 ${
              hoverButton && phase === 'idle' ? 'bg-[#2b2b2b]' : 'bg-[#151515]'
            } active:scale-[0.98] disabled:cursor-default`}
          >
            {phase === 'idle' && <span>Sign in with Email</span>}
            {phase === 'checking' && authSource === 'demo' && (
              <span className="inline-flex items-center gap-2.5">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Checking
              </span>
            )}
            {phase === 'checking' && authSource === 'google' && <span>Waiting for Google…</span>}
            {phase === 'welcome' && <span>Welcome back, {welcomeName}</span>}
          </button>

          <p className="mt-4 text-center text-[11.5px] leading-[1.45] text-[#8a877f]">
            Google sign-up saves orders to your account. Email sign-in is a quick demo preview.
          </p>
        </form>
      </div>
    </div>
  );
}
