import { Dumbbell } from 'lucide-react';

interface BrandLogoProps {
  gymName?: string;
  compact?: boolean;
}

export function BrandLogo({ gymName = 'IRON FORCE FITNESS CLUB', compact = false }: BrandLogoProps) {
  const primary = gymName.replace('FITNESS CLUB', '').trim() || 'IRON FORCE';
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#39FF14] text-black shadow-[0_0_20px_rgba(57,255,20,0.45)]">
        <Dumbbell className="h-5 w-5 stroke-[2.6]" />
      </div>
      <div className="leading-none">
        <span className="block font-display text-base font-black tracking-wider text-white sm:text-lg">
          {primary}
        </span>
        {!compact && (
          <span className="block text-[10px] font-semibold tracking-[0.26em] text-[#39FF14]">
            FITNESS CLUB
          </span>
        )}
      </div>
    </div>
  );
}
