import { ArrowLeft, Compass, LogOut, ShoppingBag, User } from 'lucide-react';
import { DESK_SPECS, type SceneId } from '../content';
import type { AuthUser } from './PipLoginModal';

interface TopBarProps {
  activeSceneId: SceneId | 'views';
  visible: boolean;
  interactiveMode: boolean;
  scrollProgress: number;
  cartCount: number;
  user: AuthUser | null;
  onSelectScene: (id: SceneId | 'views') => void;
  onToggleInteractive: () => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

const TOP_NAV_ITEMS: { id: SceneId | 'views'; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'views', label: '3D Views' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'charging', label: 'Charging' },
  { id: 'specifications', label: 'Specs' },
];

export function TopBar({
  activeSceneId,
  visible,
  interactiveMode,
  scrollProgress,
  cartCount,
  user,
  onSelectScene,
  onToggleInteractive,
  onOpenCart,
  onOpenLogin,
  onSignOut,
}: TopBarProps) {
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-8 border-b border-white/10 bg-[#090a0c]/88 px-4 md:h-16 md:px-8 ui-fade ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => onSelectScene('overview')}
        className="font-pixel whitespace-nowrap shrink-0 text-[16px] tracking-[0.02em] text-[#f4f4f2] hover:opacity-85 transition-opacity md:text-[18px]"
      >
        {DESK_SPECS.brand}
      </button>

      {/* Zone 2: 5 concise single-line text nav links */}
      <nav aria-label="Showroom sections" className="hidden items-center gap-6 md:flex">
        {TOP_NAV_ITEMS.map((item) => {
          const active = activeSceneId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScene(item.id)}
              className={`relative whitespace-nowrap shrink-0 py-1 text-[13px] font-medium transition-colors ${
                active ? 'text-[#f4f4f2]' : 'text-[#9ea2aa] hover:text-[#f4f4f2]'
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute inset-x-0 -bottom-0.5 h-px bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Sign in / Account + Cart + Explore 3D toggle */}
      <div className="flex shrink-0 items-center gap-2">
        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            title={`Signed in as ${user.email} — click to sign out`}
            className="hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#8ff0c2]/30 bg-[#8ff0c2]/10 px-2.5 text-[11.5px] font-medium text-[#d8fceb] hover:border-[#8ff0c2]/60 hover:bg-[#8ff0c2]/18 transition-colors sm:inline-flex"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-4 w-4 rounded-full object-cover"
              />
            ) : (
              <User className="h-3.5 w-3.5 text-[#8ff0c2]" />
            )}
            <span>{user.name.split(' ')[0]}</span>
            <LogOut className="h-3 w-3 opacity-65" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/18 bg-white/5 px-2.5 text-[12px] font-medium text-[#f4f4f2] hover:border-white/45 hover:bg-white/12 transition-colors"
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign in</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Open cart (${cartCount} items)`}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/18 bg-white/5 px-2.5 text-[12px] font-medium text-[#f4f4f2] hover:border-white/45 hover:bg-white/12 transition-colors"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span className="font-mono-tech text-[11px]">{cartCount}</span>
        </button>

        <button
          type="button"
          onClick={onToggleInteractive}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/22 bg-white/8 px-3.5 text-[12px] font-medium text-[#f4f4f2] hover:border-white/50 hover:bg-white/14 transition-colors"
        >
          {interactiveMode ? (
            <>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Story
            </>
          ) : (
            <>
              <Compass className="h-3.5 w-3.5" />
              Explore 3D
            </>
          )}
        </button>
      </div>

      {/* Subtle hairline scroll-progress indicator along bottom border */}
      {!interactiveMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[1.5px] origin-left bg-white/75"
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, scrollProgress))})`,
            transition: 'transform 80ms linear',
          }}
        />
      )}
    </header>
  );
}
