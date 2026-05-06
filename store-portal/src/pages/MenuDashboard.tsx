import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  FolderPlus,
  Package,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import type { CategoryRow, MenuItemRow } from '@/lib/domain-types';
import {
  createModifierGroupApi,
  createModifierOptionApi,
  deleteModifierGroupApi,
  deleteModifierOptionApi,
  updateModifierOptionNestedApi,
} from '@/lib/menu-modifiers';
import {
  useMenuCategoriesQuery,
  useMenuItemsQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useCreateMenuItemMutation,
  useUpdateMenuItemMutation,
  useDeleteMenuItemMutation,
} from '@/queries/menu-queries';
import { qk } from '@/lib/query-keys';
import { getApiErrorMessage } from '@/lib/api-json';
import { APP_DELIVERY_NAME } from '@/lib/brand';
import { BrandLogo } from '@/components/layout/BrandLogo';

function parsePrice(p: number | string): number {
  if (typeof p === 'string') return parseFloat(p);
  return Number(p);
}

function formatBrl(n: number): string {
  return n.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

type ItemFormState = {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  isAvailable: boolean;
  listedInMenu: boolean;
};

const emptyItemForm = (): ItemFormState => ({
  name: '',
  description: '',
  price: 0,
  categoryId: '',
  isAvailable: true,
  listedInMenu: true,
});

export default function MenuDashboard() {
  const { currentStore, storesLoading, user } = useAuth();
  const storeId = currentStore?.id ?? '';
  const qc = useQueryClient();
  const bumpMenuItems = useCallback(() => {
    if (storeId) {
      void qc.invalidateQueries({ queryKey: qk.menuItems(storeId) });
    }
  }, [qc, storeId]);

  const categoriesQ = useMenuCategoriesQuery(storeId, !!storeId);
  const itemsQ = useMenuItemsQuery(storeId, !!storeId);

  const createCat = useCreateCategoryMutation(storeId);
  const updateCat = useUpdateCategoryMutation(storeId);
  const deleteCat = useDeleteCategoryMutation(storeId);
  const createItem = useCreateMenuItemMutation(storeId);
  const updateItem = useUpdateMenuItemMutation(storeId);
  const deleteItemMut = useDeleteMenuItemMutation(storeId);

  const categories = categoriesQ.data ?? [];
  const items = itemsQ.data ?? [];
  const isLoading =
    !!storeId && (categoriesQ.isPending || itemsQ.isPending);

  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(
    null,
  );
  const [catName, setCatName] = useState('');

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormState>(emptyItemForm);

  const [modItem, setModItem] = useState<MenuItemRow | null>(null);
  const [modDialogOpen, setModDialogOpen] = useState(false);
  const [gName, setGName] = useState('');
  const [gMin, setGMin] = useState(0);
  const [gMax, setGMax] = useState('');

  useEffect(() => {
    if (!itemDialogOpen) setEditingItem(null);
  }, [itemDialogOpen]);

  useEffect(() => {
    if (!modItem || !modDialogOpen) return;
    const fresh = items.find((i) => i.id === modItem.id);
    if (fresh) setModItem(fresh);
  }, [items, modItem?.id, modDialogOpen]);

  const openNewCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatDialogOpen(true);
  };

  const openEditCategory = (cat: CategoryRow) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDialogOpen(true);
  };

  const saveCategory = async () => {
    try {
      if (editingCategory) {
        await updateCat.mutateAsync({
          categoryId: editingCategory.id,
          name: catName.trim(),
        });
        toast.success('Categoria atualizada!');
      } else {
        await createCat.mutateAsync({ name: catName.trim() });
        toast.success('Categoria criada!');
      }
      setCatDialogOpen(false);
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  const deleteCategory = async (cat: CategoryRow) => {
    if (!confirm(`Excluir categoria "${cat.name}"?`)) return;
    try {
      await deleteCat.mutateAsync(cat.id);
      toast.success('Categoria excluída!');
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  const openNewItem = (categoryId?: string) => {
    setEditingItem(null);
    setItemForm({
      ...emptyItemForm(),
      categoryId: categoryId ?? '',
    });
    setItemDialogOpen(true);
  };

  const openEditItem = (item: MenuItemRow) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      description: item.description ?? '',
      price: parsePrice(item.price),
      categoryId: item.categoryId ?? '',
      isAvailable: item.isAvailable,
      listedInMenu: item.listedInMenu !== false,
    });
    setItemDialogOpen(true);
  };

  const openModifiers = (item: MenuItemRow) => {
    setModItem(item);
    setGName('');
    setGMin(0);
    setGMax('');
    setModDialogOpen(true);
  };

  const saveItem = async () => {
    try {
      if (editingItem) {
        await updateItem.mutateAsync({
          itemId: editingItem.id,
          body: {
            name: itemForm.name.trim(),
            description: itemForm.description || undefined,
            price: itemForm.price,
            categoryId: itemForm.categoryId || undefined,
            isAvailable: itemForm.isAvailable,
            listedInMenu: itemForm.listedInMenu,
          },
        });
        toast.success('Item atualizado!');
      } else {
        await createItem.mutateAsync({
          name: itemForm.name.trim(),
          description: itemForm.description || undefined,
          price: itemForm.price,
          categoryId: itemForm.categoryId || undefined,
          isAvailable: itemForm.isAvailable,
          listedInMenu: itemForm.listedInMenu,
        });
        toast.success('Item criado!');
      }
      setItemDialogOpen(false);
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  const deleteItem = async (item: MenuItemRow) => {
    if (!confirm(`Excluir "${item.name}"?`)) return;
    try {
      await deleteItemMut.mutateAsync(item.id);
      toast.success('Item excluído!');
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  const toggleAvailability = async (item: MenuItemRow) => {
    try {
      await updateItem.mutateAsync({
        itemId: item.id,
        body: { isAvailable: !item.isAvailable },
      });
    } catch (error: unknown) {
      toast.error(await getApiErrorMessage(error));
    }
  };

  const addModifierGroup = async () => {
    if (!modItem || !gName.trim()) {
      toast.error('Informe o nome do grupo.');
      return;
    }
    let maxN: number | undefined;
    if (gMax.trim() !== '') {
      maxN = parseInt(gMax, 10);
      if (Number.isNaN(maxN) || maxN < 1) {
        toast.error('Máximo inválido (deixe vazio para ilimitado).');
        return;
      }
    }
    try {
      await createModifierGroupApi(storeId, modItem.id, {
        name: gName.trim(),
        minSelect: gMin,
        maxSelect: maxN,
      });
      toast.success('Grupo criado.');
      setGName('');
      setGMin(0);
      setGMax('');
      bumpMenuItems();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erro ao criar grupo.');
    }
  };

  if (storesLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Carregando lojas…</p>
      </div>
    );
  }

  if (!currentStore) {
    if (user?.roles.includes('STORE_STAFF')) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center max-w-md mx-auto gap-4 animate-fade-in">
          <BrandLogo
            muted
            size="md"
            className="h-14 w-14 min-h-14 min-w-14 shadow-none"
          />
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Nenhuma loja vinculada a você
            </h2>
            <p className="text-muted-foreground text-sm">
              Para cadastrar sua própria loja, o administrador precisa remover
              seu acesso de funcionário antes. Use o painel da loja em que foi
              convidado até lá.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] text-center max-w-md mx-auto gap-4 animate-fade-in">
        <BrandLogo
          muted
          size="md"
          className="h-14 w-14 min-h-14 min-w-14 shadow-none"
        />
        <div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Nenhuma loja cadastrada
          </h2>
          <p className="text-muted-foreground text-sm mb-4">
            Cadastre seu estabelecimento na página pública de cadastro. Use o
            mesmo e-mail se já tiver conta no app {APP_DELIVERY_NAME}.
          </p>
          <Button asChild>
            <Link to="/store/register">Ir para cadastro da loja</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!storeId) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-center">
        <Package className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Nenhuma loja selecionada
        </h2>
        <p className="text-muted-foreground">
          Cadastre ou selecione uma loja para gerenciar o cardápio.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Cardápio</h1>
          <p className="text-muted-foreground">{currentStore?.name}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={openNewCategory}>
            <FolderPlus className="h-4 w-4 mr-2" />
            Nova Categoria
          </Button>
          <Button onClick={() => openNewItem()}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Item
          </Button>
        </div>
      </div>

      {categories.length === 0 ? (
        <Card className="shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BrandLogo
              muted
              size="sm"
              className="h-12 w-12 min-h-12 min-w-12 mb-3 shadow-none"
            />
            <p className="text-muted-foreground">
              Nenhuma categoria ainda. Comece criando uma!
            </p>
          </CardContent>
        </Card>
      ) : (
        categories.map((cat) => {
          const catItems = items.filter((i) => i.categoryId === cat.id);
          return (
            <Card key={cat.id} className="shadow-card">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {cat.name}
                    <Badge variant="secondary" className="text-xs font-normal">
                      {catItems.length}{' '}
                      {catItems.length === 1 ? 'item' : 'itens'}
                    </Badge>
                  </CardTitle>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditCategory(cat)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteCategory(cat)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openNewItem(cat.id)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {catItems.length > 0 && (
                <CardContent className="pt-0">
                  <div className="divide-y divide-border">
                    {catItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-3 gap-4"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground truncate">
                              {item.name}
                            </span>
                            {!item.isAvailable && (
                              <Badge
                                variant="outline"
                                className="text-xs text-muted-foreground"
                              >
                                Indisponível
                              </Badge>
                            )}
                            {item.listedInMenu === false && (
                              <Badge
                                variant="outline"
                                className="text-xs text-amber-700 dark:text-amber-400"
                              >
                                Só montagem
                              </Badge>
                            )}
                            {(item.modifierGroups?.length ?? 0) > 0 && (
                              <Badge variant="secondary" className="text-xs font-normal">
                                {item.modifierGroups!.length}{' '}
                                {item.modifierGroups!.length === 1
                                  ? 'grupo'
                                  : 'grupos'}
                              </Badge>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-sm text-muted-foreground truncate mt-0.5">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                          {formatBrl(parsePrice(item.price))}
                        </span>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={item.isAvailable}
                            onCheckedChange={() => toggleAvailability(item)}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditItem(item)}
                            title="Editar item"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openModifiers(item)}
                            title="Grupos e sub-itens"
                          >
                            <Layers className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteItem(item)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })
      )}

      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? 'Altere o nome da categoria'
                : 'Dê um nome para a nova categoria'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="catName">Nome</Label>
              <Input
                id="catName"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ex: Pratos principais"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={saveCategory}
              disabled={
                createCat.isPending ||
                updateCat.isPending ||
                !catName.trim()
              }
            >
              {createCat.isPending || updateCat.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Salvar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Editar Item' : 'Novo Item'}
            </DialogTitle>
            <DialogDescription>
              {editingItem
                ? 'Altere os dados do item'
                : 'Preencha os dados do novo item'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={itemForm.name}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Nome do item"
              />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                value={itemForm.description}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Descrição opcional"
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preço (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={itemForm.price || ''}
                  onChange={(e) =>
                    setItemForm((f) => ({
                      ...f,
                      price: parseFloat(e.target.value || '0'),
                    }))
                  }
                  placeholder="0,00"
                />
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select
                  value={itemForm.categoryId}
                  onValueChange={(v) =>
                    setItemForm((f) => ({ ...f, categoryId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={itemForm.isAvailable}
                onCheckedChange={(checked) =>
                  setItemForm((f) => ({ ...f, isAvailable: checked }))
                }
              />
              <Label>Disponível</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={itemForm.listedInMenu}
                onCheckedChange={(checked) =>
                  setItemForm((f) => ({ ...f, listedInMenu: checked }))
                }
              />
              <div className="space-y-0.5">
                <Label>Aparece no cardápio</Label>
                <p className="text-xs text-muted-foreground">
                  Desligue para itens usados só dentro de outros (sabores,
                  metades, etc.).
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={saveItem}
              disabled={
                createItem.isPending ||
                updateItem.isPending ||
                !itemForm.name.trim() ||
                !itemForm.categoryId
              }
            >
              {createItem.isPending || updateItem.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Salvar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modDialogOpen}
        onOpenChange={(open) => {
          setModDialogOpen(open);
          if (!open) setModItem(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Montagem: {modItem?.name}</DialogTitle>
            <DialogDescription>
              Grupos de escolha (ex.: sabores). Cada opção pode apontar para
              outro item do cardápio para abrir uma montagem aninhada.
            </DialogDescription>
          </DialogHeader>

          {modItem && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border p-3 space-y-2 bg-muted/20">
                <p className="text-sm font-medium">Novo grupo</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Nome (ex.: Sabores)"
                    value={gName}
                    onChange={(e) => setGName(e.target.value)}
                  />
                  <Input
                    type="number"
                    min={0}
                    max={99}
                    placeholder="Mín. escolhas"
                    value={gMin}
                    onChange={(e) =>
                      setGMin(parseInt(e.target.value || '0', 10))
                    }
                  />
                </div>
                <Input
                  type="number"
                  min={1}
                  max={99}
                  placeholder="Máximo (vazio = ilimitado)"
                  value={gMax}
                  onChange={(e) => setGMax(e.target.value)}
                />
                <Button type="button" size="sm" onClick={addModifierGroup}>
                  Adicionar grupo
                </Button>
              </div>

              {(modItem.modifierGroups ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum grupo ainda — item simples até você adicionar opções.
                </p>
              ) : (
                <div className="space-y-3">
                  {(modItem.modifierGroups ?? []).map((g) => (
                    <div
                      key={g.id}
                      className="rounded-lg border border-border p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm">{g.name}</p>
                          <p className="text-xs text-muted-foreground">
                            mín {g.minSelect}
                            {g.maxSelect != null
                              ? ` · máx ${g.maxSelect}`
                              : ' · máx ilimitado'}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={async () => {
                            if (!confirm(`Excluir grupo "${g.name}"?`)) return;
                            try {
                              await deleteModifierGroupApi(
                                storeId,
                                modItem.id,
                                g.id,
                              );
                              toast.success('Grupo excluído.');
                              bumpMenuItems();
                            } catch (e: unknown) {
                              toast.error(
                                e instanceof Error
                                  ? e.message
                                  : 'Erro ao excluir.',
                              );
                            }
                          }}
                        >
                          Excluir grupo
                        </Button>
                      </div>
                      <div className="divide-y divide-border text-sm">
                        {g.options.map((opt) => (
                          <div
                            key={opt.id}
                            className="py-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <span className="font-medium">{opt.name}</span>
                              <span className="text-muted-foreground text-xs ml-2">
                                +
                                {formatBrl(parsePrice(opt.priceDelta as number))}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Select
                                value={opt.nestedMenuItemId ?? '_none'}
                                onValueChange={async (v) => {
                                  try {
                                    await updateModifierOptionNestedApi(
                                      storeId,
                                      modItem.id,
                                      g.id,
                                      opt.id,
                                      v === '_none' ? null : v,
                                    );
                                    bumpMenuItems();
                                  } catch (e: unknown) {
                                    toast.error(
                                      e instanceof Error
                                        ? e.message
                                        : 'Erro ao vincular sub-item.',
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger className="w-[200px] h-8 text-xs">
                                  <SelectValue placeholder="Sub-item" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="_none">
                                    Sem sub-item
                                  </SelectItem>
                                  {items
                                    .filter((it) => it.id !== modItem.id)
                                    .map((it) => (
                                      <SelectItem key={it.id} value={it.id}>
                                        {it.name}
                                      </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                onClick={async () => {
                                  if (!confirm(`Excluir opção "${opt.name}"?`))
                                    return;
                                  try {
                                    await deleteModifierOptionApi(
                                      storeId,
                                      modItem.id,
                                      g.id,
                                      opt.id,
                                    );
                                    toast.success('Opção excluída.');
                                    bumpMenuItems();
                                  } catch (e: unknown) {
                                    toast.error(
                                      e instanceof Error
                                        ? e.message
                                        : 'Erro.',
                                    );
                                  }
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <ModifierOptionAddRow
                        storeId={storeId}
                        menuItemId={modItem.id}
                        groupId={g.id}
                        parentItemId={modItem.id}
                        items={items}
                        onDone={bumpMenuItems}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModDialogOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ModifierOptionAddRowProps = {
  storeId: string;
  menuItemId: string;
  groupId: string;
  parentItemId: string;
  items: MenuItemRow[];
  onDone: () => void;
};

function ModifierOptionAddRow({
  storeId,
  menuItemId,
  groupId,
  parentItemId,
  items,
  onDone,
}: ModifierOptionAddRowProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('0');
  const [nest, setNest] = useState('_none');

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Nome da opção é obrigatório.');
      return;
    }
    const p = parseFloat(price || '0');
    if (Number.isNaN(p)) {
      toast.error('Preço inválido.');
      return;
    }
    try {
      await createModifierOptionApi(storeId, menuItemId, groupId, {
        name: name.trim(),
        priceDelta: p,
        nestedMenuItemId: nest === '_none' ? undefined : nest,
      });
      toast.success('Opção adicionada.');
      setName('');
      setPrice('0');
      setNest('_none');
      onDone();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erro ao adicionar.');
    }
  };

  return (
    <div className="flex flex-col gap-2 pt-2 border-t border-border">
      <p className="text-xs font-medium text-muted-foreground">Nova opção</p>
      <div className="flex flex-wrap gap-2 items-end">
        <Input
          className="flex-1 min-w-[120px]"
          placeholder="Nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          type="number"
          step="0.01"
          className="w-28"
          placeholder="R$ extra"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <Select value={nest} onValueChange={setNest}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Sub-item" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_none">Sem sub-item</SelectItem>
            {items
              .filter((it) => it.id !== parentItemId)
              .map((it) => (
                <SelectItem key={it.id} value={it.id}>
                  {it.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Button type="button" size="sm" variant="secondary" onClick={submit}>
          <Plus className="h-4 w-4 mr-1" />
          Adicionar
        </Button>
      </div>
    </div>
  );
}
