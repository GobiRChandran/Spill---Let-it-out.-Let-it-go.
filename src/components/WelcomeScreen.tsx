import { RantWordmark } from './RantWordmark';
import { AppScreen } from '../machines/rantMachines';

interface WelcomeScreenProps {
  onSelect: (screen: AppScreen) => void;
}

export function WelcomeScreen({ onSelect }: WelcomeScreenProps) {
  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-5 py-5 md:px-12 md:py-7">
      {/* Top: Ember dot top-left, Rant logo centered */}
      <header className="relative flex items-center justify-center pt-2">
        <span className="absolute left-0 h-2 w-2 rounded-full bg-[#D2542A]" aria-hidden="true" />
        <RantWordmark className="h-9 w-auto text-[#E9E2D7]" />
      </header>

      {/* Center: Headline */}
      <main className="my-auto mx-auto flex w-full flex-col items-center text-center py-2">
        <h1 className="font-editorial text-[clamp(2rem,7vw,2.75rem)] leading-[1.08] tracking-tight text-[#E9E2D7] max-w-xs">
          Some things don&apos;t need an answer.
        </h1>
      </main>

      {/* Bottom: • SPEAK  • WRITE  • UPLOAD */}
      <footer className="mx-auto w-full max-w-xs pb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onSelect('speak')}
          className="font-mono-state text-[11px] text-[#E9E2D7] hover:text-[#D2542A] inline-flex items-center gap-2 transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
          SPEAK
        </button>
        <button
          type="button"
          onClick={() => onSelect('write')}
          className="font-mono-state text-[11px] text-[#E9E2D7] hover:text-[#D2542A] inline-flex items-center gap-2 transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
          WRITE
        </button>
        <button
          type="button"
          onClick={() => onSelect('upload')}
          className="font-mono-state text-[11px] text-[#E9E2D7] hover:text-[#D2542A] inline-flex items-center gap-2 transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
          UPLOAD
        </button>
      </footer>
    </div>
  );
}
