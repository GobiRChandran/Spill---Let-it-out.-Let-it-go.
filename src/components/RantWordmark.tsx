interface RantWordmarkProps {
  className?: string;
}

/**
 * Reusable handwritten-style wordmark for "Rant" with natural script lettering
 * and the signature upward-slanted underline flourish.
 * Kept unchanged from V1; uses currentColor for Ash & Silver darkroom legibility.
 */
export function RantWordmark({ className = 'h-8 w-auto text-[#E8E0D2]' }: RantWordmarkProps) {
  return (
    <svg
      viewBox="0 0 118 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Spill"
      role="img"
    >
      <text
        x="8"
        y="31"
        fill="currentColor"
        style={{
          fontFamily: '"Caveat", cursive',
          fontSize: '36px',
          fontWeight: 700,
          letterSpacing: '-0.02em',
        }}
      >
        Spill
      </text>
      <path
        d="M12 41 C34 37, 66 34, 96 32"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.88"
      />
    </svg>
  );
}
