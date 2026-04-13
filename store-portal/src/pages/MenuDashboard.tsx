import { useState, useEffect } from 'react';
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
  UtensilsCrossed,
  Package,
} from 'lucide-react';
import { toast } from 'sonner';
import type { CategoryRow, MenuItemRow } from '@/api/types';
import {
  useMenuCategoriesQuery,
  useMenuItemsQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useCreateMenuItemMutation,
  useUpdateMenuItemMutation,
  useDeleteMenuItemMutation,
} from '@/hooks/api/useMenu';
import { getApiErrorMessage } from '@/api/json';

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
};

const emptyItemForm = (): ItemFormState => ({
  name: '',
  description: '',
  price: 0,
  categoryId: '',
  isAvailable: true,
});

export default function MenuDashboard() {
  const { currentStore } = useAuth();
  const storeId = currentStore?.id ?? '';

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

  useEffect(() => {
    if (!itemDialogOpen) setEditingItem(null);
  }, [itemDialogOpen]);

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
    });
    setItemDialogOpen(true);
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
            <UtensilsCrossed className="h-12 w-12 text-muted-foreground mb-3" />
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
                          >
                            <Pencil className="h-4 w-4" />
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
    </div>
  );
}
