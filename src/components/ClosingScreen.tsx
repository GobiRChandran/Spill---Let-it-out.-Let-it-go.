interface ClosingScreenProps {
  onRestart: () => void;
}

export function ClosingScreen({ onRestart }: ClosingScreenProps) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 py-8 md:px-12">
      <header className="flex items-center justify-between">
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          RELEASED
        </span>
      </header>

      <main className="my-auto max-w-lg space-y-6">
        <h2 className="font-editorial text-4xl md:text-5xl leading-[1.1] text-[#E8E0D2]">
          You don&apos;t have to carry it all.
        </h2>
      </main>

      <footer className="hairline-t pt-5 flex items-center justify-between">
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          MEMORY CLEARED.
        </span>
        <button
          type="button"
          onClick={onRestart}
          className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] hover:border-[#D2542A] inline-flex items-center gap-2.5 transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
          Let something else go
        </button>
      </footer>
    </div>
  );
}
