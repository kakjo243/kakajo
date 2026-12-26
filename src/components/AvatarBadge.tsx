import { Check } from 'lucide-react';
import { getInitials } from '../utils/format';

interface AvatarBadgeProps {
  name: string;
  color: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
  ring?: boolean;
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
} as const;

export function AvatarBadge({
  name,
  color,
  accent = '#13151B',
  size = 'md',
  verified = false,
  ring = false,
}: AvatarBadgeProps) {
  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${SIZE_MAP[size]} rounded-full flex items-center justify-center font-display font-bold tracking-tight text-white select-none ${
          ring ? 'ring-2 ring-white/90' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${color}, ${accent} 135%)`,
        }}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
      {verified && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#14C6C6] text-[#0A0B0E] flex items-center justify-center ring-2 ring-[#0A0B0E]"
          title="Créateur vérifié"
        >
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}
