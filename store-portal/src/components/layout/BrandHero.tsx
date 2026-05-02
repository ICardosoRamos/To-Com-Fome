import { BRAND_NAME, PORTAL_PRODUCT_NAME } from '@/lib/brand';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/layout/BrandLogo';

type BrandHeroProps = {
  tagline?: string;
  className?: string;
};

/** Cabeçalho de marca usado em login, cadastro e páginas públicas. */
export function BrandHero({
  tagline = 'Gerencie seu estabelecimento',
  className,
}: BrandHeroProps) {
  return (
    <div className={cn('flex flex-col items-center mb-8', className)}>
      <div className="mb-4">
        <BrandLogo size="md" />
      </div>
      <p className="text-sm font-semibold text-primary text-center">{BRAND_NAME}</p>
      <h1 className="text-2xl font-bold text-foreground mt-1 text-center leading-tight">
        {PORTAL_PRODUCT_NAME}
      </h1>
      <p className="text-muted-foreground mt-1 text-center text-sm max-w-md">
        {tagline}
      </p>
    </div>
  );
}
