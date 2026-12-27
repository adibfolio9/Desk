import { ArrowLeft, Compass, ShoppingBag } from 'lucide-react';
import { DESK_SPECS, type SceneId } from '../content';

interface TopBarProps {
  activeSceneId: SceneId | 'views';
  visible: boolean;
  interactiveMode: boolean;
  scrollProgress: number;
  cartCount: number;
  onSelectScene: (id: SceneId | 'views') => void;
  onToggleInteractive: () => void;
  onOpenCart: () => void;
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
  onSelectScene,
  onToggleInteractive,
  onOpenCart,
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
        className="whitespace-nowrap shrink-0 text-[15px] font-semibold tracking-[-0.02em] text-[#f4f4f2] hover:opacity-85 transition-opacity md:text-[16px]"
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

      {/* Zone 3: Cart icon trigger + Explore 3D / Back to Story toggle */}
      <div className="flex shrink-0 items-center gap-2">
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
