interface LoaderProps {
  progress: number;
  visible: boolean;
}

export function Loader({ progress, visible }: LoaderProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090a0c] ui-fade ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!visible}
    >
      {/* Subtle architectural hairline frame lines */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-8 opacity-20">
        <span className="block h-px w-16 bg-white md:w-28" />
        <span className="block h-px w-16 bg-white md:w-28" />
      </div>

      <div className="relative flex items-center justify-center w-24 h-24">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92">
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1.25"
          />
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke="#f4f4f2"
            strokeWidth="1.5"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>

        <span className="absolute font-mono-tech text-xs tracking-wider text-[#f4f4f2]">
          {clamped}%
        </span>
      </div>

      <div className="mt-7 flex flex-col items-center gap-3">
        <p className="font-mono-tech text-[11px] tracking-[0.26em] text-[#d6d8dd]">
          PREPARING YOUR EXPERIENCE
        </p>
        <div className="h-px w-36 bg-white/10 overflow-hidden relative">
          <div
            className="h-full bg-white/75"
            style={{
              width: `${clamped}%`,
              transition: 'width 220ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
