export function BrandLogo({
  subtitle,
  compact = false,
  variant = 'dark',
}: {
  subtitle?: string;
  compact?: boolean;
  variant?: 'dark' | 'light';
}) {
  const isDark = variant === 'dark';

  return (
    <div className="flex items-center gap-3 select-none">
      {isDark ? (
        <div
          className={`relative overflow-hidden shrink-0 rounded-lg ${
            compact ? 'w-14 h-10' : 'w-16 h-12'
          }`}
        >
          <img
            src="/brand-icon.jpg"
            alt="LeadRadar Miami"
            className="w-full h-[185%] max-w-none object-cover object-top mix-blend-lighten"
          />
        </div>
      ) : (
        <svg
          width={compact ? 68 : 82}
          height={compact ? 44 : 52}
          viewBox="0 0 184 114"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 drop-shadow-[0_4px_14px_rgba(14,165,233,0.22)]"
        >
          <defs>
            <linearGradient id="lr-retouch-l" x1="16" y1="10" x2="54" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id="lr-retouch-r" x1="66" y1="10" x2="158" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0369A1" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id="lr-retouch-skyline" x1="36" y1="28" x2="128" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id="lr-retouch-water" x1="14" y1="76" x2="170" y2="83" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.15" />
            </linearGradient>
          </defs>

          <path d="M23 11H44L33 64H56L53 75H15L23 11Z" fill="url(#lr-retouch-l)" />
          <path
            d="M65 11H107C122.5 11 132 19 132 31.5C132 41.5 125 48.5 114 50.8L130 75H107L94 53H85.5L81 75H60L65 11ZM87 41.5H101.5C107.2 41.5 111.2 38 111.2 32.2C111.2 27 107.5 24 101 24H89.8L87 41.5Z"
            fill="url(#lr-retouch-r)"
          />
          <path d="M10 68C44 40 98 22 170 17C108 29 56 50 21 77L10 68Z" fill="#FFFFFF" />
          <path
            d="M34 75V54H41V75H45V45H54V75H58V35H68V75H72V27H83V75H87V40H97V75H101V49H110V75H114V57H122V75H126V62H132V75H34Z"
            fill="url(#lr-retouch-skyline)"
            stroke="#7DD3FC"
            strokeWidth="1.2"
          />
          <path
            d="M132 75L149 55L166 75M149 55V75M136 68H162"
            stroke="#7DD3FC"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 76C58 72 126 72 172 76C126 79 58 79 12 76Z" fill="url(#lr-retouch-water)" />
        </svg>
      )}

      <div>
        <p
          className={`font-extrabold tracking-tight leading-none text-lg ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Lead<span className={isDark ? 'text-sky-400' : 'text-sky-600'}>Radar</span>
        </p>
        <p
          className={`italic font-semibold text-xs tracking-widest mt-0.5 ${
            isDark ? 'text-sky-300' : 'text-sky-700'
          }`}
        >
          {subtitle ?? 'Miami'}
        </p>
      </div>
    </div>
  );
}
