import { useAuth } from '@/contexts/AuthContext';
import {
  useRespondToOrderMutation,
  useStoreOrdersQuery,
} from '@/queries/orders-queries';
import { useStoreOrdersRealtime } from '@/hooks/use-store-orders-realtime';
import { useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, Package, RefreshCw, Store, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getApiErrorMessage } from '@/lib/api-json';

function formatOrderStatus(status: string): string {
  const labels: Record<string, string> = {
    PENDING_ACCEPTANCE: 'Pendente',
    ACCEPTED: 'Aceito',
    REJECTED: 'Recusado',
    CREATED: 'Criado',
    PAID: 'Pago',
    PREPARING: 'Preparando',
    READY: 'Pronto',
    ASSIGNED: 'Atribuído',
    WAITING_AT_STORE: 'Aguardando na loja',
    PICKED_UP: 'Retirado',
    DELIVERING: 'Em entrega',
    DELIVERED: 'Entregue',
    CANCELED: 'Cancelado',
  };
  return labels[status] ?? status;
}

function customerLabel(order: {
  customerId: string;
  customer?: { fullName?: string | null; email?: string | null } | null;
}): string {
  const c = order.customer;
  if (c?.fullName?.trim()) return c.fullName.trim();
  if (c?.email?.trim()) return c.email.trim();
  return order.customerId.slice(0, 8) + '…';
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentStore, accessToken, isAuthenticated } = useAuth();

  const storeId = currentStore?.id;
  const ordersQuery = useStoreOrdersQuery(storeId ?? null, !!storeId);
  const respondMutation = useRespondToOrderMutation(storeId);

  const realtimeStatus = useStoreOrdersRealtime({
    storeId,
    enabled: !!storeId && !!accessToken && isAuthenticated,
    queryClient,
  });

  const handleRespond = async (
    orderId: string,
    decision: 'accept' | 'reject',
  ) => {
    try {
      await respondMutation.mutateAsync({ orderId, decision });
      toast.success(decision === 'accept' ? 'Pedido aceito.' : 'Pedido recusado.');
    } catch (e: unknown) {
      toast.error(await getApiErrorMessage(e));
    }
  };

  if (!currentStore) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Store className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Nenhuma loja selecionada</h2>
        <p className="text-muted-foreground mb-4">
          Cadastre ou selecione uma loja para ver os pedidos.
        </p>
        <Button onClick={() => navigate('/store/register')}>
          Cadastrar loja
        </Button>
      </div>
    );
  }

  const apiFailed = ordersQuery.isError;
  const orders = ordersQuery.data ?? [];

  const realtimeWaiting =
    !!storeId &&
    !!accessToken &&
    realtimeStatus !== 'connected' &&
    realtimeStatus !== 'error';

  const showBlockingLoading =
    ordersQuery.isPending ||
    (ordersQuery.isSuccess && realtimeWaiting);

  const realtimeFailed = realtimeStatus === 'error';

  return (
    <div className="max-w-5xl animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <Package className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Pedidos</h1>
            <p className="text-sm text-muted-foreground">{currentStore.name}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={ordersQuery.isFetching}
          onClick={() =>
            void queryClient.invalidateQueries({
              queryKey: ['orders', 'store', storeId],
            })
          }
        >
          {ordersQuery.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span className="ml-2">Atualizar lista</span>
        </Button>
      </div>

      {apiFailed && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar os pedidos</AlertTitle>
          <AlertDescription>
            Verifique a API ou sua sessão e tente novamente.
          </AlertDescription>
        </Alert>
      )}

      {realtimeFailed && !apiFailed && (
        <Alert variant="destructive">
          <WifiOff className="h-4 w-4" />
          <AlertTitle>Tempo real indisponível</AlertTitle>
          <AlertDescription>
            A lista foi carregada pela API, mas a conexão WebSocket falhou.
            Use &quot;Atualizar lista&quot; ou recarregue a página.
          </AlertDescription>
        </Alert>
      )}

      {showBlockingLoading && !apiFailed && (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
          <Loader2 className="h-10 w-10 animate-spin" />
          <p className="text-sm">
            Carregando pedidos e conectando ao tempo real…
          </p>
        </div>
      )}

      {!showBlockingLoading && !apiFailed && (
        <>
          {orders.length === 0 ? (
            <p className="text-muted-foreground py-12 text-center border rounded-lg border-dashed">
              Nenhum pedido ainda. Novos pedidos aparecerão aqui automaticamente.
            </p>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const pending =
                      order.status === 'PENDING_ACCEPTANCE';
                    const busy =
                      respondMutation.isPending &&
                      respondMutation.variables?.orderId === order.id;
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs">
                          {order.id}
                        </TableCell>
                        <TableCell>
                          {formatOrderStatus(order.status)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {format(parseISO(order.createdAt), "dd/MM/yyyy HH:mm", {
                            locale: ptBR,
                          })}
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">
                          {customerLabel(order)}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          {pending ? (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                disabled={busy}
                                onClick={() =>
                                  void handleRespond(order.id, 'accept')
                                }
                                className="inline-flex items-center gap-2"
                              >
                                {busy &&
                                respondMutation.variables?.decision ===
                                  'accept' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : null}
                                Aceitar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  void handleRespond(order.id, 'reject')
                                }
                                className="inline-flex items-center gap-2"
                              >
                                {busy &&
                                respondMutation.variables?.decision ===
                                  'reject' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : null}
                                Recusar
                              </Button>
                            </>
                          ) : (
                            <span className="text-muted-foreground text-xs">
                              —
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
