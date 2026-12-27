import { ChevronLeft, ChevronRight, Compass, Layers, RotateCw } from 'lucide-react';
import { EXPLORER_VIEWS, type ExplorerViewId, type SceneId } from '../content';

interface ViewExplorerSectionProps {
  activeViewId: ExplorerViewId;
  exploded: boolean;
  rotateEnabled: boolean;
  onSelectView: (id: ExplorerViewId) => void;
  onToggleExploded: () => void;
  onToggleRotate: () => void;
  onEnterExplore: (sceneId: SceneId) => void;
}

export function ViewExplorerSection({
  activeViewId,
  exploded,
  rotateEnabled,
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

  const handleStep = (delta: -1 | 1) => {
    const nextIdx = (activeIdx + delta + EXPLORER_VIEWS.length) % EXPLORER_VIEWS.length;
    onSelectView(EXPLORER_VIEWS[nextIdx].id);
  };

  return (
    <section
      id="section-views"
      className="relative flex min-h-screen w-full flex-col justify-between px-4 pb-8 pt-24 md:px-10 md:pb-10"
    >
      {/* Quiet top-left view caption keeping the center 3D model completely unobstructed */}
      <div className="pointer-events-auto flex max-w-md flex-col gap-1.5 border-l border-white/25 pl-4">
        <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[#a6aab2]">
          <span>3D View Explorer</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span>
            {String(activeIdx + 1).padStart(2, '0')} / {String(EXPLORER_VIEWS.length).padStart(2, '0')}
          </span>
        </div>
        <h2 className="text-[clamp(1.45rem,2.6vw,2rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]">
          {currentView.label}
        </h2>
        <p className="text-[13.5px] leading-[1.5] text-[#b4b7be]">{currentView.caption}</p>
      </div>

      {/* Bottom configurator-style view selector bar */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-[1220px] flex-col gap-2.5 border border-white/14 bg-[#090a0c]/88 p-2.5 md:flex-row md:items-center md:justify-between md:gap-3 md:p-3">
        {/* Left: Prev/Next + horizontally scrollable view selector strip */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous 3D view"
            onClick={() => handleStep(-1)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-white/16 text-[#c9cbd1] hover:border-white/45 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            role="tablist"
            aria-label="Select 3D camera angle"
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
          >
            {EXPLORER_VIEWS.map((view) => {
              const active = view.id === currentView.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectView(view.id)}
                  className={`shrink-0 whitespace-nowrap border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'border-white bg-[#f4f4f2] text-[#090a0c]'
                      : 'border-white/12 bg-transparent text-[#a8abb3] hover:border-white/35 hover:text-[#f4f4f2]'
                  }`}
                >
                  {view.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Next 3D view"
            onClick={() => handleStep(1)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-white/16 text-[#c9cbd1] hover:border-white/45 hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Exploded toggle, Turntable toggle, and Free 360° entry */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-white/10 pt-2 md:border-l md:border-t-0 md:pl-3 md:pt-0">
          <button
            type="button"
            aria-pressed={exploded}
            onClick={onToggleExploded}
            className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap border px-2.5 text-[11.5px] font-medium transition-colors ${
              exploded
                ? 'border-white bg-[#f4f4f2] text-[#090a0c]'
                : 'border-white/18 bg-transparent text-[#d6d8dd] hover:border-white/45 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {exploded ? 'Assemble' : 'Explode'}
          </button>

          <button
            type="button"
            aria-pressed={rotateEnabled}
            onClick={onToggleRotate}
            className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap border px-2.5 text-[11.5px] font-medium transition-colors ${
              rotateEnabled
                ? 'border-white/45 bg-white/12 text-[#f4f4f2]'
                : 'border-white/18 bg-transparent text-[#9ea2aa] hover:border-white/40 hover:text-white'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Rotate
          </button>

          <button
            type="button"
            onClick={() => onEnterExplore(currentView.sceneLink)}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap border border-white/25 bg-white/10 px-3 text-[11.5px] font-medium text-[#f4f4f2] hover:border-white/55 hover:bg-white/18 transition-colors"
          >
            <Compass className="h-3.5 w-3.5" />
            Free 360°
          </button>
        </div>
      </div>
    </section>
  );
}
