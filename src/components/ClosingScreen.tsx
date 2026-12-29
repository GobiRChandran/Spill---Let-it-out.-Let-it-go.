interface ClosingScreenProps {
  onRestart: () => void;
}

export function ClosingScreen({ onRestart }: ClosingScreenProps) {
  return (
    <div className="screen-shell relative flex min-h-dvh w-full flex-col justify-between">
      <header className="flex items-center justify-between" />

      <main className="my-auto mx-auto max-w-lg text-center space-y-6">
        <h2 className="heading-hero text-[#E8E0D2]">
          You don&apos;t have to carry it all.
        </h2>
      </main>

      <footer className="hairline-t pt-5 pb-1 flex flex-col items-center gap-3 text-center">
        <button
          type="button"
          onClick={onRestart}
          className="btn-primary"
        >
          Let something else go
        </button>
      </footer>
    </div>
  );
}
