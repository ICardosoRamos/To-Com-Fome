import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthApi } from '@/api/generated/apis/AuthApi';
import { Configuration } from '@/api/generated/runtime';
import { RegisterDtoRoleEnum } from '@/api/generated/models/RegisterDto';
import { getApiBaseUrl } from '@/lib/api-env';
import { getApiErrorMessage } from '@/lib/api-json';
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
import { Mail, Lock, User, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BrandHero } from '@/components/layout/BrandHero';
import {
  APP_COURIER_NAME,
  APP_DELIVERY_NAME,
  PORTAL_PRODUCT_NAME,
} from '@/lib/brand';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem.');
      return;
    }
    if (password.length < 8) {
      toast.error('A senha deve ter pelo menos 8 caracteres.');
      return;
    }

    setIsLoading(true);
    try {
      const authApi = new AuthApi(
        new Configuration({ basePath: getApiBaseUrl() }),
      );
      await authApi.authControllerRegister({
        registerDto: {
          email,
          password,
          fullName: fullName.trim() || undefined,
          role: RegisterDtoRoleEnum.StoreAdmin,
        },
      });
      toast.success('Conta criada! Faça login para continuar.');
      navigate('/login');
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        <BrandHero tagline="Conta para donos e equipe — o CNPJ da loja você cadastra em Cadastrar loja." />
        <p className="text-muted-foreground text-sm text-center -mt-4 mb-8 max-w-md mx-auto">
          O cadastro da loja (CNPJ) é na página{' '}
          <Link to="/store/register" className="text-primary underline">
            Cadastrar loja
          </Link>
          , antes ou depois do login.
        </p>

        <Card className="shadow-card-hover border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Cadastro no {PORTAL_PRODUCT_NAME}</CardTitle>
            <CardDescription>
              Use um e-mail válido — pode ser necessário verificar o dispositivo
              no primeiro acesso
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome (opcional)</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Nome do responsável ou da empresa"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                    autoComplete="name"
                  />
                </div>
              </div>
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
                    autoComplete="email"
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
                    placeholder="Mínimo 8 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Repita a senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Criar conta'
                )}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Já usa o app {APP_DELIVERY_NAME} ou o {APP_COURIER_NAME}? Não crie
                outra conta aqui —{' '}
                <Button variant="link" className="h-auto p-0" asChild>
                  <Link to="/store/register">cadastre a loja</Link>
                </Button>{' '}
                com o mesmo e-mail e senha na página de CNPJ.
              </p>
              <p className="text-center text-sm text-muted-foreground">
                Já tem acesso ao {PORTAL_PRODUCT_NAME}?{' '}
                <Button variant="link" className="h-auto p-0" asChild>
                  <Link to="/login">Entrar</Link>
                </Button>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
