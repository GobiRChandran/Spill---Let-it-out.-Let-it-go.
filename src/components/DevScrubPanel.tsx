import { useState } from 'react';

interface DevScrubPanelProps {
  burnProgress: number;
  onBurnProgressChange: (v: number) => void;
  wind: number;
  onWindChange: (v: number) => void;
  inflation: number;
  onInflationChange: (v: number) => void;
  activeState: string;
}

export function DevScrubPanel({
  burnProgress,
  onBurnProgressChange,
  wind,
  onWindChange,
  inflation,
  onInflationChange,
  activeState,
}: DevScrubPanelProps) {
  const [open, setOpen] = useState(false);

  if (!import.meta.env.DEV || !window.location.search.includes('dev=1')) return null;

  return (
    <div className="fixed top-4 right-4 z-50 text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="hairline-box bg-[#0B0B0A]/90 px-2.5 py-1 font-mono-state text-[10px] text-[#8C8578] hover:text-[#E8E0D2] transition-colors"
      >
        DEV · {activeState}
      </button>

      {open && (
        <div className="mt-2 w-60 hairline-box bg-[#0B0B0A]/95 p-3 space-y-3 text-[#E8E0D2]">
          <div>
            <div className="flex justify-between font-mono-state text-[10px] text-[#8C8578] mb-1">
              <span>Burn</span>
              <span>{Math.round(burnProgress * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={burnProgress}
              onChange={(e) => onBurnProgressChange( parseFloat(e.target.value) )}
              className="w-full accent-[#D2542A]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono-state text-[10px] text-[#8C8578] mb-1">
              <span>Inflation</span>
              <span>{Math.round(inflation * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={inflation}
              onChange={(e) => onInflationChange(parseFloat(e.target.value))}
              className="w-full accent-[#D2542A]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono-state text-[10px] text-[#8C8578] mb-1">
              <span>Wind</span>
              <span>{wind.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={wind}
              onChange={(e) => onWindChange(parseFloat(e.target.value))}
              className="w-full accent-[#A7AAA6]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
