import { useState } from 'react';

interface CheckInScreenProps {
  onNext: () => void;
}

const OPTIONS = [
  'A little lighter.',
  'Still processing.',
  'I just needed to say it.',
] as const;

export function CheckInScreen({ onNext }: CheckInScreenProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelect = (label: string) => {
    setSelected(label);
    window.setTimeout(() => {
      onNext();
    }, 320);
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-6 py-8">
      <header className="flex items-center justify-end">
        <button
          type="button"
          onClick={onNext}
          className="font-mono-state text-[11px] text-[#8C8578] hover:text-[#E9E2D7]"
        >
          SKIP
        </button>
      </header>

      <main className="my-auto mx-auto w-full flex flex-col items-center text-center space-y-7">
        <div className="h-3 w-3 rounded-full border border-[#D2542A]/80" aria-hidden="true" />

        <h2 className="font-editorial text-3xl text-[#E9E2D7]">
          How are you feeling now?
        </h2>

        <div className="w-full space-y-3 text-left">
          {OPTIONS.map((label) => {
            const isSelected = selected === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleSelect(label)}
                className={`w-full hairline-box px-4 py-3.5 text-sm text-[#E9E2D7] flex items-center gap-3 transition-colors ${
                  isSelected
                    ? 'border-[#D2542A] bg-[#D2542A]/15'
                    : 'bg-[#08090D]/60 hover:border-[#D2542A]'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${isSelected ? 'bg-[#E3B23C]' : 'bg-[#D2542A]'}`} />
                {label}
              </button>
            );
          })}
        </div>
      </main>

      <footer className="pb-2 text-center">
        <button
          type="button"
          onClick={onNext}
          className="hairline-box px-5 py-2 font-mono-state text-[10px] text-[#BFC6D0] hover:border-[#D2542A]"
        >
          Start Again
        </button>
      </footer>
    </div>
  );
}
