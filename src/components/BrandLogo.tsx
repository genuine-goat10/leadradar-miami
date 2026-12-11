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
      <div
        className={`relative overflow-hidden shrink-0 rounded-lg bg-[#050B18] ${
          compact ? 'w-14 h-10' : 'w-16 h-12'
        } ${isDark ? '' : 'ring-1 ring-slate-900/10 shadow-sm'}`}
      >
        <img
          src="/brand-icon.jpg"
          alt="LeadRadar Miami"
          className="w-full h-[185%] max-w-none object-cover object-top"
        />
      </div>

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