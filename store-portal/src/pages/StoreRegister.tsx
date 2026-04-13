import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  formatCNPJ,
  cleanCNPJ,
  isValidCNPJ,
  lookupCNPJ,
  validateCNAE,
  type CNPJLookupResult,
} from '@/lib/cnpj';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { useCreateStoreMutation } from '@/hooks/api/useStores';
import { getApiErrorMessage } from '@/api/json';

export default function StoreRegisterPage() {
  const navigate = useNavigate();
  const { refreshStores } = useAuth();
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
      const addr = [
        data.logradouro,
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
    if (!cnaeValid) {
      toast.error('Valide o CNPJ antes de continuar.');
      return;
    }

    try {
      await createStore.mutateAsync({
        name,
        addressLine1: address || undefined,
        description:
          [phone && `Tel: ${phone}`, cnpj && `CNPJ: ${cleanCNPJ(cnpj)}`]
            .filter(Boolean)
            .join(' · ') || undefined,
      });
      await refreshStores();
      toast.success('Loja cadastrada com sucesso!');
      navigate('/');
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 flex items-start justify-center pt-12">
      <div className="w-full max-w-2xl animate-fade-in">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>

        <Card className="shadow-card-hover">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Store className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <CardTitle>Cadastrar Loja</CardTitle>
                <CardDescription>
                  Informe o CNPJ para validar e preencher os dados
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

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createStore.isPending}
                  >
                    {createStore.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Cadastrar Loja'
                    )}
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
