import { BRAND_NAME, PORTAL_PRODUCT_NAME } from '@/lib/brand';

/** Página reservada — o app redireciona `/` para `/menu`. Mantida para referência. */
const Index = () => (
  <div className="flex min-h-screen items-center justify-center bg-background p-6">
    <div className="text-center max-w-md space-y-2 animate-fade-in">
      <p className="text-sm font-semibold text-primary">{BRAND_NAME}</p>
      <h1 className="text-xl font-bold text-foreground">{PORTAL_PRODUCT_NAME}</h1>
      <p className="text-sm text-muted-foreground">
        Use as rotas do aplicativo (ex.: /menu) para navegar.
      </p>
    </div>
  </div>
);

export default Index;
