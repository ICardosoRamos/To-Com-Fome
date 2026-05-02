import { BRAND_LOGO_SRC, BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/utils';

const sizeClass = {
  sm: 'h-9 w-9 min-h-9 min-w-9 rounded-xl',
  md: 'h-16 w-16 min-h-16 min-w-16 rounded-2xl',
  lg: 'h-20 w-20 min-h-20 min-w-20 rounded-2xl',
} as const;

type BrandLogoProps = {
  size?: keyof typeof sizeClass;
  className?: string;
  /** Tom mais suave (estados vazios, ilustrações secundárias) */
  muted?: boolean;
};

export function BrandLogo({
  size = 'md',
  className,
  muted = false,
}: BrandLogoProps) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt={BRAND_NAME}
      width={size === 'sm' ? 36 : size === 'md' ? 64 : 80}
      height={size === 'sm' ? 36 : size === 'md' ? 64 : 80}
      className={cn(
        'object-contain shadow-primary',
        sizeClass[size],
        muted && 'opacity-55',
        className,
      )}
      decoding="async"
    />
  );
}
