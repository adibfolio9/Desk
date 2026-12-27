import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Ruler,
  RotateCw,
  Save,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DESK_SPECS,
  SCENE_CHAPTERS,
  type MemoryPreset,
  type SceneId,
} from '../content';
import { cmToFeet } from '../showroom/util';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeSceneId: SceneId;
  onSelectScene: (id: SceneId) => void;
  heightCm: number;
  targetHeightCm: number;
  onHeightSliderChange: (cm: number) => void;
  onHoldDirection: (dir: -1 | 0 | 1) => void;
  presets: MemoryPreset[];
  presetValues: Record<MemoryPreset['id'], number>;
  activePresetId: MemoryPreset['id'] | null;
  onSelectPreset: (id: MemoryPreset['id']) => void;
  onSavePreset: (id: MemoryPreset['id']) => void;
  hotspotsEnabled: boolean;
  onToggleHotspots: () => void;
  dimensionsEnabled: boolean;
  onToggleDimensions: () => void;
  autoRotateEnabled: boolean;
  onToggleAutoRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  savedNotice: string | null;
}

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  activeSceneId,
  onSelectScene,
  heightCm,
  targetHeightCm,
  onHeightSliderChange,
  onHoldDirection,
  presets,
  presetValues,
  activePresetId,
  onSelectPreset,
  onSavePreset,
  hotspotsEnabled,
  onToggleHotspots,
  dimensionsEnabled,
  onToggleDimensions,
  autoRotateEnabled,
  onToggleAutoRotate,
  onZoomIn,
  onZoomOut,
  savedNotice,
}: ControlDockProps) {
  const displayCm = Math.round(heightCm);
  const displayFt = cmToFeet(heightCm);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center px-3 md:bottom-5">
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 border border-white/15 bg-[#0c0d10]/88 px-3 py-1 font-mono-tech text-[10.5px] text-[#c9cbd1] hover:border-white/35 hover:text-white transition-colors whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {/* Main unified bottom dock */}
      <div
        className={`pointer-events-auto w-full max-w-[980px] border border-white/12 bg-[#0b0c0f]/92 ui-fade ${
          collapsed
            ? 'opacity-0 translate-y-6 pointer-events-none max-h-0 overflow-hidden border-transparent'
            : 'opacity-100 translate-y-0'
        }`}
      >
        {/* Row 1: 8-Chapter Navigation Strip */}
        <div className="thin-scroll flex items-center gap-1 overflow-x-auto border-b border-white/10 px-2.5 py-1.5">
          {SCENE_CHAPTERS.map((chapter) => {
            const active = activeSceneId === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSelectScene(chapter.id)}
                className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                  active
                    ? 'bg-white text-[#090a0c]'
                    : 'text-[#a8abb2] hover:bg-white/8 hover:text-[#f4f4f2]'
                }`}
              >
                <span className="hidden sm:inline">{chapter.label}</span>
                <span className="sm:hidden">{chapter.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Electric Height Simulation + Memory Presets + Camera Tools */}
        <div className="flex flex-col gap-2.5 px-3 py-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          {/* Height Control Cluster */}
          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Lower desk"
                onPointerDown={() => onHoldDirection(-1)}
                onPointerUp={() => onHoldDirection(0)}
                onPointerLeave={() => onHoldDirection(0)}
                onPointerCancel={() => onHoldDirection(0)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onHeightSliderChange(Math.max(DESK_SPECS.minHeightCm, targetHeightCm - 2));
                  }
                }}
                className="inline-flex h-8 w-8 items-center justify-center border border-white/18 bg-white/5 text-[#f4f4f2] hover:bg-white/14 active:bg-white active:text-[#090a0c] transition-colors"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Raise desk"
                onPointerDown={() => onHoldDirection(1)}
                onPointerUp={() => onHoldDirection(0)}
                onPointerLeave={() => onHoldDirection(0)}
                onPointerCancel={() => onHoldDirection(0)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onHeightSliderChange(Math.min(DESK_SPECS.maxHeightCm, targetHeightCm + 2));
                  }
                }}
                className="inline-flex h-8 w-8 items-center justify-center border border-white/18 bg-white/5 text-[#f4f4f2] hover:bg-white/14 active:bg-white active:text-[#090a0c] transition-colors"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-w-[82px] shrink-0">
              <div className="flex items-baseline gap-1.5 font-mono-tech">
                <span className="text-[15px] font-medium text-[#f4f4f2]">{displayCm} cm</span>
                <span className="text-[10.5px] text-[#8d929b]">{displayFt} ft</span>
              </div>
            </div>

            <div className="flex min-w-[115px] flex-1 items-center gap-2 sm:min-w-[140px]">
              <span className="font-mono-tech text-[10px] text-[#7e838c]">
                {DESK_SPECS.minHeightCm}
              </span>
              <input
                type="range"
                aria-label="Desk height in centimeters"
                min={DESK_SPECS.minHeightCm}
                max={DESK_SPECS.maxHeightCm}
                step={0.5}
                value={targetHeightCm}
                onChange={(e) => onHeightSliderChange(Number(e.target.value))}
                className="desk-slider"
              />
              <span className="font-mono-tech text-[10px] text-[#7e838c]">
                {DESK_SPECS.maxHeightCm}
              </span>
            </div>
          </div>

          {/* Memory Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((p) => {
              const active = activePresetId === p.id;
              const val = Math.round(presetValues[p.id]);
              return (
                <div key={p.id} className="inline-flex items-stretch">
                  <button
                    type="button"
                    onClick={() => onSelectPreset(p.id)}
                    className={`whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium border transition-colors ${
                      active
                        ? 'border-white bg-white/14 text-white'
                        : 'border-white/12 bg-transparent text-[#b4b7be] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {p.shortLabel}
                    <span className="ml-1.5 font-mono-tech text-[10px] opacity-75">{val}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Save current height to ${p.label}`}
                    title={`Save ${displayCm} cm to ${p.label}`}
                    onClick={() => onSavePreset(p.id)}
                    className="inline-flex items-center justify-center border border-l-0 border-white/12 px-1.5 text-[#8d929b] hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Save className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
            {savedNotice && (
              <span className="ml-1 font-mono-tech text-[10px] text-[#d6d8dd]">
                {savedNotice}
              </span>
            )}
          </div>

          {/* Camera & Display Toggles */}
          <div className="flex items-center gap-1 border-t border-white/10 pt-2 lg:border-t-0 lg:border-l lg:pl-3 lg:pt-0 shrink-0">
            <button
              type="button"
              onClick={onToggleHotspots}
              title="Toggle feature hotspots"
              aria-pressed={hotspotsEnabled}
              className={`inline-flex h-8 items-center gap-1.5 border px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                hotspotsEnabled
                  ? 'border-white/45 bg-white/12 text-white'
                  : 'border-white/12 text-[#9fa3ab] hover:text-white'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hotspots</span>
            </button>
            <button
              type="button"
              onClick={onToggleDimensions}
              title="Toggle dimension lines"
              aria-pressed={dimensionsEnabled}
              className={`inline-flex h-8 items-center gap-1.5 border px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                dimensionsEnabled
                  ? 'border-white/45 bg-white/12 text-white'
                  : 'border-white/12 text-[#9fa3ab] hover:text-white'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dims</span>
            </button>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              title="Toggle idle rotation"
              aria-pressed={autoRotateEnabled}
              aria-label="Toggle idle rotation"
              className={`inline-flex h-8 w-8 items-center justify-center border transition-colors ${
                autoRotateEnabled
                  ? 'border-white/45 bg-white/12 text-white'
                  : 'border-white/12 text-[#9fa3ab] hover:text-white'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center border border-white/12 text-[#c9cbd1] hover:bg-white/10 hover:text-white transition-colors"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center border border-white/12 text-[#c9cbd1] hover:bg-white/10 hover:text-white transition-colors"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
