import { ChevronLeft, ChevronRight, Compass, Layers, RotateCw } from 'lucide-react';
import { EXPLORER_VIEWS, type ExplorerViewId, type SceneId } from '../content';

interface ViewExplorerSectionProps {
  activeViewId: ExplorerViewId;
  exploded: boolean;
  rotateEnabled: boolean;
  dockVisible: boolean;
  onSelectView: (id: ExplorerViewId) => void;
  onToggleExploded: () => void;
  onToggleRotate: () => void;
  onEnterExplore: (sceneId: SceneId) => void;
}

export function ViewExplorerSection({
  activeViewId,
  exploded,
  rotateEnabled,
  dockVisible,
  onSelectView,
  onToggleExploded,
  onToggleRotate,
  onEnterExplore,
}: ViewExplorerSectionProps) {
  const activeIdx = Math.max(
    0,
    EXPLORER_VIEWS.findIndex((v) => v.id === activeViewId),
  );
  const currentView = EXPLORER_VIEWS[activeIdx];
  const progressPct = ((activeIdx + 1) / EXPLORER_VIEWS.length) * 100;

  const handleStep = (delta: -1 | 1) => {
    const nextIdx = (activeIdx + delta + EXPLORER_VIEWS.length) % EXPLORER_VIEWS.length;
    onSelectView(EXPLORER_VIEWS[nextIdx].id);
  };

  return (
    <section
      id="section-views"
      className="relative flex min-h-[118vh] w-full flex-col justify-between px-4 pb-32 pt-24 md:px-10 md:pb-36"
    >
      {/* Top-left view label & caption keeping the center 3D model completely unobstructed */}
      <div className="pointer-events-auto sticky top-20 z-10 flex max-w-md flex-col gap-1.5 border-l border-white/25 pl-4">
        <div className="flex items-center gap-2.5 font-mono-tech text-[11px] tracking-[0.12em] text-[#a6aab2] uppercase">
          <span>3D View Explorer</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="text-[#f4f4f2]">
            {String(activeIdx + 1).padStart(2, '0')} / {String(EXPLORER_VIEWS.length).padStart(2, '0')}
          </span>
        </div>
        <h2 className="text-[clamp(1.55rem,2.7vw,2.15rem)] leading-[1.08] tracking-[0.01em] text-[#f4f4f2]">
          {currentView.label}
        </h2>
        <p className="text-[13.5px] leading-[1.5] text-[#b4b7be]">{currentView.caption}</p>
      </div>

      {/* Sticky Bottom Control Dock (smoothly locks to viewport while browsing 3D Views) */}
      <div
        aria-hidden={!dockVisible}
        className={`fixed inset-x-3 bottom-3 z-30 mx-auto max-w-[1260px] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:inset-x-6 md:bottom-5 ${
          dockVisible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0'
        }`}
      >
        <div className="relative overflow-hidden border border-white/18 bg-[#0a0b0e]/95 shadow-[0_24px_64px_rgba(0,0,0,0.68)]">
          {/* Header Label Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2 md:px-4">
            <div className="flex items-center gap-2.5 font-mono-tech text-[10.5px] tracking-[0.12em] uppercase">
              <span className="text-[#f4f4f2]">3D View Controls</span>
              <span aria-hidden="true" className="text-white/20">|</span>
              <span className="text-[#9ea2aa]">
                Active: <strong className="font-medium text-[#e6e7ea]">{currentView.label}</strong>
              </span>
            </div>
            <div className="hidden items-center gap-2 font-mono-tech text-[10.5px] text-[#7f848e] sm:flex">
              <span>Use</span>
              <kbd className="border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-[#c9cbd1]">
                ←
              </kbd>
              <kbd className="border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-[#c9cbd1]">
                →
              </kbd>
              <span>to switch angles</span>
            </div>
          </div>

          {/* Two clearly labeled control groups */}
          <div className="flex flex-col gap-3 p-3 md:flex-row md:items-end md:justify-between md:gap-4 md:p-3.5">
            {/* Group 1: Camera Angles */}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#8d929b] uppercase">
                  Camera Angle
                </span>
                <span className="font-mono-tech text-[10px] text-[#7e838c]">
                  {String(activeIdx + 1).padStart(2, '0')} of {String(EXPLORER_VIEWS.length).padStart(2, '0')}
                </span>
              </div>

              <div className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous 3D view"
                  title="Previous view (←)"
                  onClick={() => handleStep(-1)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/16 bg-white/[0.02] text-[#c9cbd1] hover:border-white/50 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div
                  role="tablist"
                  aria-label="Select 3D camera angle"
                  className="thin-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5"
                >
                  {EXPLORER_VIEWS.map((view, idx) => {
                    const active = view.id === currentView.id;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectView(view.id)}
                        className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 text-[12px] font-medium transition-colors ${
                          active
                            ? 'border-[#f4f4f2] bg-[#f4f4f2] text-[#090a0c]'
                            : 'border-white/14 bg-white/[0.02] text-[#a8abb3] hover:border-white/38 hover:bg-white/[0.07] hover:text-[#f4f4f2]'
                        }`}
                      >
                        <span
                          className={`font-mono-tech text-[10px] ${
                            active ? 'text-[#090a0c]/65' : 'text-[#6f747e]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {view.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-label="Next 3D view"
                  title="Next view (→)"
                  onClick={() => handleStep(1)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/16 bg-white/[0.02] text-[#c9cbd1] hover:border-white/50 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Group 2: Display & Orbit Actions */}
            <div className="flex shrink-0 flex-col gap-1.5 border-t border-white/10 pt-2.5 md:border-l md:border-t-0 md:pl-4 md:pt-0">
              <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#8d929b] uppercase">
                Display &amp; Orbit
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={exploded}
                  onClick={onToggleExploded}
                  className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap border px-3 text-[12px] font-medium transition-colors ${
                    exploded
                      ? 'border-[#f4f4f2] bg-[#f4f4f2] text-[#090a0c]'
                      : 'border-white/18 bg-white/[0.03] text-[#d6d8dd] hover:border-white/48 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  {exploded ? 'Assemble' : 'Explode'}
                </button>

                <button
                  type="button"
                  aria-pressed={rotateEnabled}
                  onClick={onToggleRotate}
                  className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap border px-3 text-[12px] font-medium transition-colors ${
                    rotateEnabled
                      ? 'border-white/60 bg-white/16 text-[#f4f4f2]'
                      : 'border-white/18 bg-white/[0.03] text-[#b4b7be] hover:border-white/48 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {rotateEnabled ? 'Rotating' : 'Rotate'}
                </button>

                <button
                  type="button"
                  onClick={() => onEnterExplore(currentView.sceneLink)}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap border border-[#f4f4f2]/35 bg-white/12 px-3.5 text-[12px] font-medium text-[#f4f4f2] hover:border-[#f4f4f2] hover:bg-[#f4f4f2] hover:text-[#090a0c] transition-colors"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Free 360°
                </button>
              </div>
            </div>
          </div>

          {/* Subtle bottom angle progress indicator */}
          <div className="h-[2px] w-full bg-white/10">
            <div
              className="h-full bg-[#f4f4f2] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
