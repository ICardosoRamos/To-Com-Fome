import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { storesApi } from "@/lib/api-client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Store, Pencil, Save, X } from "lucide-react";
import { toast } from "sonner";

export default function StorePage() {
  const { currentStore, refreshStores } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });

  useEffect(() => {
    if (currentStore) {
      setForm({
        name: currentStore.name,
        phone: currentStore.phone || "",
        address: currentStore.address || "",
      });
    }
  }, [currentStore]);

  if (!currentStore) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-center animate-fade-in">
        <Store className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">Nenhuma loja cadastrada</h2>
        <p className="text-muted-foreground mb-4">Comece cadastrando sua primeira loja.</p>
        <Button onClick={() => navigate("/store/register")}>Cadastrar Loja</Button>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await storesApi.update(currentStore.id, form);
      await refreshStores();
      setIsEditing(false);
      toast.success("Loja atualizada com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar loja.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Minha Loja</h1>
        {!isEditing ? (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            <Pencil className="h-4 w-4 mr-2" />
            Editar
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setIsEditing(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Salvar
            </Button>
          </div>
        )}
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Store className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle>{currentStore.name}</CardTitle>
              <CardDescription>CNPJ: {currentStore.cnpj}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nome</Label>
            {isEditing ? (
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            ) : (
              <p className="text-foreground">{currentStore.name}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Telefone</Label>
            {isEditing ? (
              <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            ) : (
              <p className="text-foreground">{currentStore.phone || "—"}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Endereço</Label>
            {isEditing ? (
              <Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
            ) : (
              <p className="text-foreground">{currentStore.address || "—"}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
