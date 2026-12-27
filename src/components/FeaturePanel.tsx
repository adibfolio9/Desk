import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DESK_SPECS, HOTSPOTS, SCENE_CHAPTERS, TECHNICAL_SPECS, type SceneId } from '../content';

interface FeaturePanelProps {
  sceneId: SceneId;
  activeHotspotId: string | null;
  heightCm: number;
  visible: boolean;
  onDismissHotspot: () => void;
  onStepScene: (delta: -1 | 1) => void;
  onAdjustHeightDelta: (deltaCm: number) => void;
  onCycleMemory: () => void;
}

export function FeaturePanel({
  sceneId,
  activeHotspotId,
  heightCm,
  visible,
  onDismissHotspot,
  onStepScene,
  onAdjustHeightDelta,
  onCycleMemory,
}: FeaturePanelProps) {
  if (!visible) return null;

  const hotspot = activeHotspotId ? HOTSPOTS.find((h) => h.id === activeHotspotId) : null;
  const chapter = SCENE_CHAPTERS.find((c) => c.id === sceneId) ?? SCENE_CHAPTERS[0];

  const isHero = !hotspot && sceneId === 'overview';
  const showSpecs = !hotspot && sceneId === 'specifications';
  const isControllerFocus = hotspot?.id === 'controller' || (!hotspot && sceneId === 'controls');

  const headline = hotspot ? hotspot.headline : chapter.headline;
  const description = hotspot ? hotspot.description : chapter.description;
  const indexLabel = hotspot
    ? `Feature ${hotspot.number}`
    : chapter.label;

  return (
    <div
      className="pointer-events-none fixed left-4 right-4 top-20 z-20 md:left-8 md:right-auto md:top-24 md:max-w-[390px]"
    >
      <div className="pointer-events-auto space-y-3">
        <div className="flex items-center gap-3 text-[11px] font-mono-tech text-[#a8abb2]">
          <span>{indexLabel}</span>
          {hotspot && (
            <button
              type="button"
              onClick={onDismissHotspot}
              aria-label="Close feature detail"
              className="inline-flex h-6 w-6 items-center justify-center border border-white/15 bg-[#0c0d10]/85 text-[#d6d8dd] hover:border-white/40 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <h1
          className={`font-semibold tracking-[-0.025em] text-[#f4f4f2] leading-[1.06] ${
            isHero ? 'text-[clamp(1.75rem,3.4vw,2.75rem)]' : 'text-[clamp(1.35rem,2.4vw,2rem)]'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {headline}
        </h1>

        <p className="max-w-[36ch] text-[13.5px] leading-[1.55] text-[#b4b7be] md:text-[14.5px]">
          {description}
        </p>

        {/* Minimal hero summary metadata (unboxed typographic separators — zero pill boxes) */}
        {isHero && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 font-mono-tech text-[11.5px] text-[#c9cbd1]">
            <span>{DESK_SPECS.lengthCm} cm desktop</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>{DESK_SPECS.minHeightCm}–{DESK_SPECS.maxHeightCm} cm height</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>{DESK_SPECS.maxLoadKg} kg capacity</span>
          </div>
        )}

        {/* Inline quick controls when focused on Digital Control Panel */}
        {isControllerFocus && (
          <div className="inline-flex items-center gap-1.5 border border-white/15 bg-[#0d0e12]/90 p-1.5">
            <button
              type="button"
              onClick={() => onAdjustHeightDelta(3)}
              className="whitespace-nowrap px-3 py-1.5 text-[11px] font-medium text-[#f4f4f2] border border-white/15 hover:bg-white/10 transition-colors"
            >
              Up ▲
            </button>
            <button
              type="button"
              onClick={() => onAdjustHeightDelta(-3)}
              className="whitespace-nowrap px-3 py-1.5 text-[11px] font-medium text-[#f4f4f2] border border-white/15 hover:bg-white/10 transition-colors"
            >
              Down ▼
            </button>
            <button
              type="button"
              onClick={onCycleMemory}
              className="whitespace-nowrap px-3 py-1.5 text-[11px] font-medium text-[#f4f4f2] border border-white/15 hover:bg-white/10 transition-colors"
            >
              Memory (M)
            </button>
            <span className="px-2 font-mono-tech text-[12px] text-[#ef4444]">
              {Math.round(heightCm)} cm
            </span>
          </div>
        )}

        {/* Verified Technical Specifications Table on Specifications scene */}
        {showSpecs && (
          <div className="thin-scroll mt-2 max-h-[38vh] overflow-y-auto border border-white/12 bg-[#0c0d10]/90 p-4 md:max-h-[46vh]">
            <dl className="divide-y divide-white/8 text-[12px]">
              {TECHNICAL_SPECS.map((spec) => (
                <div key={spec.label} className="flex items-baseline justify-between gap-4 py-1.5">
                  <dt className="text-[#9fa3ab]">{spec.label}</dt>
                  <dd className="whitespace-nowrap font-mono-tech text-[#f4f4f2]">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Quiet prev / next step arrows for desktop chapter exploration */}
        {!hotspot && (
          <div className="hidden items-center gap-1 pt-1 md:flex">
            <button
              type="button"
              onClick={() => onStepScene(-1)}
              aria-label="Previous chapter"
              className="inline-flex h-8 w-8 items-center justify-center border border-white/14 bg-[#0c0d10]/80 text-[#c9cbd1] hover:border-white/35 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepScene(1)}
              aria-label="Next chapter"
              className="inline-flex h-8 w-8 items-center justify-center border border-white/14 bg-[#0c0d10]/80 text-[#c9cbd1] hover:border-white/35 hover:text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
