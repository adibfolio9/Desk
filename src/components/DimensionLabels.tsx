import type { ProjectedMarker } from '../showroom/showroom';

interface DimensionLabelsProps {
  labels: ProjectedMarker[];
}

export function DimensionLabels({ labels }: DimensionLabelsProps) {
  if (labels.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {labels.map((item) => {
        if (!item.visible || !item.label) return null;
        return (
          <div
            key={item.id}
            style={{
              transform: `translate3d(${item.x}px, ${item.y}px, 0) translate(-50%, -50%)`,
            }}
            className="absolute top-0 left-0 whitespace-nowrap border border-white/20 bg-[#0b0c0f]/90 px-2 py-0.5 font-mono-tech text-[11px] text-[#f4f4f2]"
          >
            {item.label}
          </div>
        );
      })}
    </div>
  );
}
