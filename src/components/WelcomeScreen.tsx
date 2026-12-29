import { RantWordmark } from './RantWordmark';
import { AppScreen } from '../machines/rantMachines';

interface WelcomeScreenProps {
  onSelect: (screen: AppScreen) => void;
}

export function WelcomeScreen({ onSelect }: WelcomeScreenProps) {
  return (
    <div className="screen-shell relative flex min-h-dvh w-full flex-col justify-between">
      {/* Top: Spill wordmark */}
      <header className="flex items-center justify-between">
        <RantWordmark className="h-8 w-auto text-[#E9E2D7]" />
      </header>

      {/* Center: Editorial headline, primary Speak CTA, secondary actions */}
      <main className="my-auto mx-auto flex w-full flex-col items-center text-center py-2">
        <h1 className="heading-hero max-w-xs">
          Some things don&apos;t need an answer.
        </h1>

        {/* Primary Speak CTA */}
        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => onSelect('speak')}
            aria-label="Tap to start speaking"
            className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#D2542A]/85 bg-[#101725]/85 hover:border-[#D2542A] active:scale-[0.97] active:bg-[#D2542A]/15 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#D2542A] focus-visible:outline-offset-4 transition-all duration-150"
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

        {/* OR divider + Secondary Upload & Write actions grouped under primary CTA */}
        <div className="mt-8 w-full space-y-3.5">
          <div className="flex items-center gap-3 px-2">
            <div className="h-px flex-1 bg-[#A7AAA6]/20" />
            <span className="font-mono-state text-[10px] text-[#8C8578]">OR</span>
            <div className="h-px flex-1 bg-[#A7AAA6]/20" />
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onSelect('upload')}
              className="btn-secondary flex-1 gap-2 whitespace-nowrap"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2.5" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <span>Upload a letter</span>
            </button>
            <button
              type="button"
              onClick={() => onSelect('write')}
              className="btn-secondary flex-1 gap-2 whitespace-nowrap"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
              <span>Write it out</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full pb-2 text-center" />
    </div>
  );
}
