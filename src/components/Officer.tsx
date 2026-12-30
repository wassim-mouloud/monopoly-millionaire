/** Our own police officer for Go To Kharrouba: one hand up to say stop, a cell window behind. */
export function Officer({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {/* The cell window. */}
      <rect x="6" y="8" width="88" height="88" rx="8" fill="#2a2d36" />
      <path d="M18 8v88M34 8v88M66 8v88M82 8v88" stroke="#4b505d" strokeWidth="4" />
      <path d="M6 30h88" stroke="#4b505d" strokeWidth="4" />
      {/* Shoulders and uniform. */}
      <path d="M20 96c0-17 10-25 24-27h14c14 2 23 10 23 27Z" fill="#27406f" />
      <path d="M58 69c14 2 23 10 23 27H66Z" fill="#1c3056" />
      <path d="m42 69 9 11 9-11-3-3H45Z" fill="#f4efe4" />
      <path d="m51 77-3 4 2 15h3l2-15Z" fill="#14161c" />
      <path d="M24 80l10-7M77 80l-9-7" stroke="#e8c765" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m66 80 5 2v4c0 3-2 5-5 6-3-1-5-3-5-6v-4Z" fill="#e8c765" />
      {/* Head. */}
      <path d="M45 58h12v10l-6 5-6-5Z" fill="#b97d56" />
      <path d="M37 40h28v10c0 9-6 15-14 15s-14-6-14-15Z" fill="#d29a70" />
      <path d="M58 40h7v10c0 8-5 14-11 15 3-6 4-15 4-25Z" fill="#b97d56" opacity=".55" />
      <path d="M37 42h-2.5v8c0 2 1 3 3 3ZM65 42h2.5v8c0 2-1 3-3 3Z" fill="#3a2418" />
      <path d="M41.5 46.5q3-2 6 0M54.5 46.5q3-2 6 0" stroke="#3a2418" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="44.8" cy="50" r="1.6" fill="#1b1512" />
      <circle cx="57.4" cy="50" r="1.6" fill="#1b1512" />
      <path d="M47 58.5h8" stroke="#7a3f2c" strokeWidth="1.9" strokeLinecap="round" />
      {/* Cap with a diamond badge. */}
      <path d="M29 27c2-11 12-15 22-15s20 4 22 15l-8 8H37Z" fill="#2f4c84" />
      <path d="M58 13c8 2 14 6 15 14l-8 8h-6Z" fill="#1c3056" />
      <path d="M36 33h30v7H36Z" fill="#14161c" />
      <path d="M34 40q17-5 34 0 1 3-2 4-15-4-30 0-3-1-2-4Z" fill="#08090c" />
      <path d="m47 19h8l3 4-7 8-7-8Z" fill="#f7f3ea" />
      <path d="M44 23h14M49 19l2 12 2-12" stroke="#a9a498" strokeWidth=".8" fill="none" />
      {/* Raised arm and open hand. */}
      <path d="M20 96c-6-8-7-18-5-27l10 1c0 7 2 12 7 16Z" fill="#27406f" />
      <path d="M13.5 64h13v7h-13Z" fill="#f4efe4" />
      <path d="M13 64V50M17 62V45M21.3 62V45M25.5 63V48" stroke="#d29a70" strokeWidth="4" strokeLinecap="round" />
      <path d="M11 54h16.5v7q0 5-5 5H16q-5 0-5-5Z" fill="#d29a70" />
      <path d="m27 60 5-5" stroke="#d29a70" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
