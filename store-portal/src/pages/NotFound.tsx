import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_NAME } from '@/lib/brand';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      '404: rota inexistente:',
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-6">
      <div className="text-center max-w-sm space-y-4">
        <p className="text-sm font-semibold text-primary">{BRAND_NAME}</p>
        <h1 className="text-4xl font-bold">404</h1>
        <p className="text-lg text-muted-foreground">Página não encontrada</p>
        <Link
          to="/menu"
          className="inline-block text-primary underline hover:text-primary/90"
        >
          Voltar ao painel
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
