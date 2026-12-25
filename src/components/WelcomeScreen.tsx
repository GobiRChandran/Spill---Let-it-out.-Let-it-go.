import { RantWordmark } from './RantWordmark';
import { AppScreen } from '../machines/rantMachines';

interface WelcomeScreenProps {
  onSelect: (screen: AppScreen) => void;
}

export function WelcomeScreen({ onSelect }: WelcomeScreenProps) {
  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-5 py-5">
      {/* Top: Spill wordmark */}
      <header className="flex items-center justify-between">
        <RantWordmark className="h-8 w-auto text-[#E9E2D7]" />
      </header>

      {/* Center: Editorial headline, primary Speak CTA, secondary actions */}
      <main className="my-auto mx-auto flex w-full flex-col items-center text-center py-2">
        <h1 className="font-editorial text-[clamp(2rem,7vw,2.75rem)] leading-[1.06] tracking-tight text-[#E9E2D7] max-w-xs">
          Some things don&apos;t need an answer.
        </h1>

        {/* Primary Speak CTA */}
        <div className="mt-6 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelect('speak')}
            aria-label="Tap to start speaking"
            className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#D2542A]/80 bg-[#101725]/85 hover:border-[#D2542A] transition-colors"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#E9E2D7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </button>
          <span className="font-mono-state text-[10px] text-[#BFC6D0]">
            Tap to start speaking
          </span>
        </div>

        {/* OR divider + Secondary Write & Upload actions grouped under primary CTA */}
        <div className="mt-7 w-full space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-px flex-1 bg-[#A7AAA6]/20" />
            <span className="font-mono-state text-[9px] text-[#8C8578]">OR</span>
            <div className="h-px flex-1 bg-[#A7AAA6]/20" />
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onSelect('upload')}
              className="flex-1 hairline-box bg-[#08090D]/60 px-3 py-2.5 font-mono-state text-[10px] text-[#E9E2D7] hover:border-[#D2542A] transition-colors"
            >
              Upload a letter
            </button>
            <button
              type="button"
              onClick={() => onSelect('write')}
              className="flex-1 hairline-box bg-[#08090D]/60 px-3 py-2.5 font-mono-state text-[10px] text-[#E9E2D7] hover:border-[#D2542A] transition-colors"
            >
              Write it out
            </button>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full pb-2 text-center" />
    </div>
  );
}
