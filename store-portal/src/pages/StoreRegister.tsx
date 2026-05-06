import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  formatCNPJ,
  cleanCNPJ,
  isValidCNPJ,
  lookupCNPJ,
  validateCNAE,
  type CNPJLookupResult,
} from '@/lib/cnpj';
import { getDeviceId } from '@/lib/device-id';
import { registerStoreWithAccount } from '@/lib/register-store';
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
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  Store,
  CheckCircle2,
  XCircle,
  Search,
  ArrowLeft,
  Mail,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCreateStoreMutation } from '@/queries/stores-queries';
import { getApiErrorMessage } from '@/lib/api-json';
import { BrandHero } from '@/components/layout/BrandHero';
import {
  APP_COURIER_NAME,
  APP_DELIVERY_NAME,
  DEVICE_LABEL_STORE_REGISTER,
} from '@/lib/brand';

export default function StoreRegisterPage() {
  const navigate = useNavigate();
  const { accessToken, user, applyPortalSession, refreshStores } = useAuth();
  const createStore = useCreateStoreMutation();

  const [cnpj, setCnpj] = useState('');
  const [cnpjData, setCnpjData] = useState<CNPJLookupResult | null>(null);
  const [cnaeValid, setCnaeValid] = useState<boolean | null>(null);
  const [matchedCNAEs, setMatchedCNAEs] = useState<
    { codigo: string; descricao: string }[]
  >([]);
  const [isLookingUp, setIsLookingUp] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLoggedInAdmin =
    !!accessToken && !!user?.roles.includes('STORE_ADMIN');
  const isStaff = !!accessToken && !!user?.roles.includes('STORE_STAFF');

  const handleCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCNPJ(e.target.value);
    setCnpj(formatted);
    if (cnpjData) {
      setCnpjData(null);
      setCnaeValid(null);
      setMatchedCNAEs([]);
    }
  };

  const handleLookupCNPJ = async () => {
    const clean = cleanCNPJ(cnpj);
    if (!isValidCNPJ(clean)) {
      toast.error('CNPJ inválido. Verifique os dígitos.');
      return;
    }

    setIsLookingUp(true);
    try {
      const data = await lookupCNPJ(clean);
      setCnpjData(data);

      if (data.situacao_cadastral !== 2) {
        toast.error('Este CNPJ não está com situação cadastral ativa.');
        setCnaeValid(false);
        return;
      }

      const { valid, matchedCNAEs: matched } = validateCNAE(data);
      setCnaeValid(valid);
      setMatchedCNAEs(matched);

      setName(data.nome_fantasia || data.razao_social);
      setPhone(data.ddd_telefone_1 || '');
      const street = [
        data.descricao_tipo_de_logradouro,
        data.logradouro,
      ]
        .filter(Boolean)
        .join(' ')
        .trim();
      const addr = [
        street,
        data.numero,
        data.complemento,
        data.bairro,
        data.municipio,
        data.uf,
      ]
        .filter(Boolean)
        .join(', ');
      setAddress(addr);

      if (!valid) {
        toast.error(
          'O CNAE deste CNPJ não corresponde a um estabelecimento de alimentação.',
        );
      } else {
        toast.success('CNPJ validado com sucesso!');
      }
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : 'Erro ao consultar CNPJ.',
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStaff) return;

    if (!cnaeValid) {
      toast.error('Valide o CNPJ antes de continuar.');
      return;
    }

    if (!isLoggedInAdmin) {
      if (!email.trim() || !password) {
        toast.error(
          'Informe o e-mail e a senha da sua conta para confirmar quem está cadastrando a loja.',
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const description =
        [phone && `Tel: ${phone}`, cnpj && `CNPJ: ${cleanCNPJ(cnpj)}`]
          .filter(Boolean)
          .join(' · ') || undefined;

      if (isLoggedInAdmin) {
        await createStore.mutateAsync({
          name,
          addressLine1: address || undefined,
          description,
        });
        await refreshStores();
        toast.success('Loja cadastrada com sucesso!');
        navigate('/');
      } else {
        const res = await registerStoreWithAccount({
          email: email.trim(),
          password,
          deviceId: getDeviceId(),
          deviceLabel: DEVICE_LABEL_STORE_REGISTER,
          store: {
            name,
            addressLine1: address || undefined,
            description,
          },
        });
        applyPortalSession(res.accessToken, res.user.email, res.user.roles);
        await refreshStores();
        toast.success('Loja cadastrada com sucesso!');
        navigate('/');
      }
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 flex items-start justify-center pt-12">
      <div className="w-full max-w-2xl animate-fade-in">
        <Button variant="ghost" onClick={() => navigate('/login')} className="mb-2">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar ao login
        </Button>

        <BrandHero
          className="mb-6"
          tagline="Cadastre o CNPJ da sua loja no ecossistema Tô Com Fome!"
        />

        {isStaff && (
          <Card className="shadow-card-hover mb-6 border-amber-500/30">
            <CardHeader>
              <CardTitle>Conta de funcionário</CardTitle>
              <CardDescription className="text-left space-y-3">
                <p>
                  Você está vinculado a um restaurante como <strong>equipe</strong>{' '}
                  (não como dono). Por isso não pode abrir um estabelecimento seu
                  enquanto continuar funcionário.
                </p>
                <p>
                  Para cadastrar <strong>sua própria loja</strong> depois, o{' '}
                  <strong>administrador da loja em que você trabalha</strong> precisa
                  remover seu acesso de funcionário no painel. Somente depois disso o
                  sistema permitirá usar este mesmo e-mail para ser dono.
                </p>
                <p className="text-muted-foreground text-sm">
                  Isso evita que alguém seja ao mesmo tempo dono de um negócio e
                  funcionário de outro sem uma decisão explícita do restaurante.
                </p>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="secondary" onClick={() => navigate('/')}>
                Ir ao painel
              </Button>
            </CardContent>
          </Card>
        )}

        {!isStaff && (
          <Card className="shadow-card-hover">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <Store className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle>Cadastrar loja</CardTitle>
                  <CardDescription className="text-left space-y-2 pt-1">
                    <p>
                      Valide o CNPJ e preencha os dados. O backend identifica sua
                      conta pelo e-mail — se você já usa o app {APP_DELIVERY_NAME},{' '}
                      o {APP_COURIER_NAME} ou já é dono de outra loja, informe o{' '}
                      <strong>mesmo e-mail</strong>{' '}
                      e confirme com a <strong>senha que já usa</strong>.
                    </p>
                    <p>
                      Ainda não tem usuário?{' '}
                      <Link to="/register" className="text-primary underline">
                        Criar conta
                      </Link>{' '}
                      primeiro.
                    </p>
                    {isLoggedInAdmin && (
                      <p className="text-sm text-muted-foreground">
                        Você já está logado como dono — basta validar o CNPJ e
                        cadastrar (segunda loja ou mais).
                      </p>
                    )}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <div className="flex gap-2">
                    <Input
                      id="cnpj"
                      placeholder="00.000.000/0000-00"
                      value={cnpj}
                      onChange={handleCnpjChange}
                      className="font-mono"
                      maxLength={18}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleLookupCNPJ}
                      disabled={isLookingUp || cleanCNPJ(cnpj).length !== 14}
                    >
                      {isLookingUp ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  {cnaeValid !== null && (
                    <div
                      className={`p-3 rounded-lg border ${cnaeValid ? 'bg-accent border-secondary' : 'bg-destructive/10 border-destructive/30'}`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {cnaeValid ? (
                          <CheckCircle2 className="h-4 w-4 text-secondary" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                        <span className="font-medium text-sm">
                          {cnaeValid
                            ? 'CNAE válido para alimentação'
                            : 'CNAE não compatível'}
                        </span>
                      </div>
                      {matchedCNAEs.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {matchedCNAEs.map((cnae) => (
                            <Badge
                              key={cnae.codigo}
                              variant="secondary"
                              className="text-xs"
                            >
                              {cnae.codigo} — {cnae.descricao}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {cnpjData && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {cnpjData.razao_social}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {cnaeValid && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome da Loja</Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nome fantasia"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Telefone</Label>
                      <Input
                        id="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(00) 0000-0000"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">Endereço</Label>
                      <Input
                        id="address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Rua, número, bairro, cidade"
                      />
                    </div>

                    {!isLoggedInAdmin && (
                      <div className="space-y-4 rounded-lg border border-border p-4 bg-muted/30">
                        <p className="text-sm font-medium text-foreground">
                          Confirmar sua conta
                        </p>
                        <p className="text-xs text-muted-foreground">
                          O sistema localiza seu usuário pelo e-mail. Digite a senha
                          atual da conta (a mesma do app {APP_DELIVERY_NAME}, se for o
                          caso).
                        </p>
                        <div className="space-y-2">
                          <Label htmlFor="email">E-mail</Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="pl-10"
                              required={!isLoggedInAdmin}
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
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="pl-10"
                              required={!isLoggedInAdmin}
                              minLength={8}
                              autoComplete="current-password"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isSubmitting || createStore.isPending}
                    >
                      {isSubmitting || createStore.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Cadastrar loja'
                      )}
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
