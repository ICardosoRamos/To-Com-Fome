import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Mail, Lock, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-json';
import { BrandHero } from '@/components/layout/BrandHero';
import {
  APP_COURIER_NAME,
  APP_DELIVERY_NAME,
  PORTAL_PRODUCT_NAME,
} from '@/lib/brand';

export default function LoginPage() {
  const { login, verifyDevice } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('cliente@seed.tocomfome.local');
  const [password, setPassword] = useState('SenhaInicial123!');
  const [isLoading, setIsLoading] = useState(false);
  const [showDeviceVerification, setShowDeviceVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationId, setVerificationId] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const result = await login(email, password);
      if (
        'requiresDeviceVerification' in result &&
        result.requiresDeviceVerification &&
        result.verificationId
      ) {
        setVerificationId(result.verificationId);
        setShowDeviceVerification(true);
        toast.info(
          'Verificação de dispositivo necessária. Verifique seu e-mail.',
        );
      } else if ('forbiddenPortalRole' in result && result.forbiddenPortalRole) {
        toast.error(
          `O ${PORTAL_PRODUCT_NAME} é só para donos e equipe. Se você usa o app ${APP_DELIVERY_NAME} ou o ${APP_COURIER_NAME}, use a opção abaixo para cadastrar sua loja com o mesmo e-mail.`,
        );
      } else {
        toast.success('Login realizado com sucesso!');
        navigate('/');
      }
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationId) {
      toast.error('Sessão de verificação inválida. Faça login novamente.');
      return;
    }
    setIsLoading(true);
    try {
      const result = await verifyDevice(
        verificationCode,
        email,
        verificationId,
      );
      if ('forbiddenPortalRole' in result && result.forbiddenPortalRole) {
        toast.error(
          `O ${PORTAL_PRODUCT_NAME} é só para donos e equipe. Cadastre sua loja com o mesmo e-mail na página indicada abaixo.`,
        );
        setShowDeviceVerification(false);
        setVerificationId(null);
        return;
      }
      toast.success('Dispositivo verificado com sucesso!');
      navigate('/');
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        <BrandHero />

        <Card className="shadow-card-hover border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">
              {showDeviceVerification ? 'Verificar Dispositivo' : 'Entrar'}
            </CardTitle>
            <CardDescription>
              {showDeviceVerification
                ? 'Digite o código enviado para seu e-mail'
                : 'Use suas credenciais para acessar'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!showDeviceVerification ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Entrar'
                  )}
                </Button>
                <div className="text-center text-sm text-muted-foreground pt-2 space-y-2">
                  <p>
                    <Button variant="link" className="h-auto p-0" asChild>
                      <Link to="/register">Criar conta para restaurante</Link>
                    </Button>
                  </p>
                  <p>
                    Já usa o app {APP_DELIVERY_NAME} ou o {APP_COURIER_NAME} e quer
                    abrir sua loja?{' '}
                    <Button variant="link" className="h-auto p-0" asChild>
                      <Link to="/store/register">Cadastrar loja com o mesmo e-mail</Link>
                    </Button>
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyDevice} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Código de verificação</Label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="code"
                      type="text"
                      placeholder="000000"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="pl-10 text-center text-lg tracking-widest"
                      maxLength={6}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Verificar'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setShowDeviceVerification(false);
                    setVerificationId(null);
                  }}
                >
                  Voltar ao login
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
