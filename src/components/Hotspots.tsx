import { HOTSPOTS } from '../content';
import type { ProjectedMarker } from '../showroom/showroom';

interface HotspotsProps {
  markers: ProjectedMarker[];
  activeId: string | null;
  enabled: boolean;
  onSelect: (id: string) => void;
}

export function Hotspots({ markers, activeId, enabled, onSelect }: HotspotsProps) {
  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {markers.map((marker) => {
        if (!marker.visible) return null;
        const meta = HOTSPOTS.find((h) => h.id === marker.id);
        if (!meta) return null;
        const isActive = activeId === marker.id;

        return (
          <button
            key={marker.id}
            type="button"
            onClick={() => onSelect(marker.id)}
            aria-label={`${meta.number}. ${meta.label}`}
            style={{
              transform: `translate3d(${marker.x}px, ${marker.y}px, 0) translate(-50%, -50%)`,
            }}
            className="group pointer-events-auto absolute top-0 left-0 flex items-center justify-center focus-visible:outline-none"
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono-tech text-[10px] tracking-tight transition-transform duration-150 ${
                isActive
                  ? 'scale-110 border-white bg-white text-[#090a0c]'
                  : 'border-white/55 bg-[#0c0d10]/85 text-[#f4f4f2] group-hover:scale-110 group-hover:border-white group-hover:bg-[#191b22]'
              }`}
            >
              {meta.number}
            </span>

            <span
              className={`pointer-events-none ml-2 whitespace-nowrap border border-white/15 bg-[#0c0d10]/92 px-2.5 py-1 text-[11px] font-medium text-[#f4f4f2] transition-opacity duration-150 ${
                isActive
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
              }`}
            >
              {meta.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
