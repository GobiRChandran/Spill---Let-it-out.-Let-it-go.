interface ClosingScreenProps {
  onRestart: () => void;
}

export function ClosingScreen({ onRestart }: ClosingScreenProps) {
  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-6 py-8">
      <header className="flex items-center justify-between" />

      <main className="my-auto mx-auto max-w-lg text-center space-y-6">
        <h2 className="font-editorial text-4xl leading-[1.1] text-[#E8E0D2]">
          You don&apos;t have to carry it all.
        </h2>
      </main>

      <footer className="hairline-t pt-5 flex flex-col items-center gap-3 text-center">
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
