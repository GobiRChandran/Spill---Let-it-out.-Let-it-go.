import { useState } from 'react';

interface CheckInScreenProps {
  onNext: () => void;
}

const OPTIONS = [
  { id: 'lighter', label: 'A little lighter.' },
  { id: 'processing', label: 'Still processing.' },
  { id: 'needed', label: 'I just needed to say it.' },
] as const;

function OptionIcon({ id }: { id: (typeof OPTIONS)[number]['id'] }) {
  if (id === 'lighter') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 14s1.5 2 3.5 2 3.5-2 3.5-2" />
        <circle cx="9" cy="10" r="0.7" fill="currentColor" />
        <circle cx="15" cy="10" r="0.7" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'processing') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <line x1="9" y1="15" x2="15" y2="15" />
        <circle cx="9" cy="10" r="0.7" fill="currentColor" />
        <circle cx="15" cy="10" r="0.7" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function CheckInScreen({ onNext }: CheckInScreenProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelect = (label: string) => {
    setSelected(label);
    window.setTimeout(() => {
      onNext();
    }, 320);
  };

  return (
    <div className="screen-shell relative flex min-h-dvh w-full flex-col justify-between">
      <header className="flex items-center justify-end">
        <button
          type="button"
          onClick={onNext}
          className="btn-nav"
        >
          SKIP
        </button>
      </header>

      <main className="my-auto mx-auto w-full flex flex-col items-center text-center space-y-7">
        <h2 className="heading-screen">
          How are you feeling now?
        </h2>

        <div className="w-full max-w-[260px] mx-auto space-y-3">
          {OPTIONS.map(({ id, label }) => {
            const isSelected = selected === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleSelect(label)}
                className={`w-full min-h-[48px] hairline-box px-4 py-3 text-sm text-[#E9E2D7] flex items-center justify-center gap-2.5 text-center transition-colors ${
                  isSelected
                    ? 'border-[#D2542A] bg-[#D2542A]/15 text-[#E9E2D7]'
                    : 'bg-[#08090D]/60 text-[#E9E2D7] hover:border-[#D2542A]'
                }`}
              >
                <span className={isSelected ? 'text-[#D2542A]' : 'text-[#BFC6D0]'}>
                  <OptionIcon id={id} />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </main>

      <footer className="pb-1 text-center">
        <button
          type="button"
          onClick={onNext}
          className="btn-primary"
        >
          Continue
        </button>
      </footer>
    </div>
  );
}
