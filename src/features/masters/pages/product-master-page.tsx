import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, DataTable, Dialog, DialogContent, DialogHeader, DialogTitle, Input, Label, Select } from "../../../components/ui";
import { useToast } from "../../../lib/use-toast";
import type { ProductItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

interface ProductForm {
  name: string;
  category: string;
  status: "ACTIVE" | "INACTIVE";
}

const EMPTY_FORM: ProductForm = {
  name: "",
  category: "",
  status: "ACTIVE"
};

export function ProductMasterPage() {
  const state = useAsyncResource(() => mastersRepository.adminProducts(), [] as ProductItem[]);
  const { toast } = useToast();

  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const columns = useMemo<ColumnDef<ProductItem>[]>(
    () => [
      { accessorKey: "name", header: "Product" },
      { accessorKey: "category", header: "Category" },
      {
        accessorKey: "status",
        header: "Status",
        cell: (ctx) => <Badge tone={ctx.row.original.status === "ACTIVE" ? "good" : "warn"}>{ctx.row.original.status}</Badge>
      },
      {
        id: "actions",
        header: "Aksi",
        cell: (ctx) => (
          <div className="flex gap-2">
            <Button variant="ghost" className="h-8 px-3 text-xs" onClick={() => setEditing(ctx.row.original)}>
              Edit
            </Button>
            <Button
              variant="destructive"
              className="h-8 px-3 text-xs"
              onClick={() => {
                void handleDelete(ctx.row.original);
              }}
            >
              Hapus
            </Button>
          </div>
        )
      }
    ],
    []
  );

  async function handleCreate() {
    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      status: form.status
    };
    if (!payload.name || !payload.category) {
      toast("Data belum lengkap", "Name dan category wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createProduct(payload);
      toast("Product dibuat", result.warning ?? result.data.name, "success");
      setForm(EMPTY_FORM);
      await state.reload();
    } catch (error) {
      toast("Gagal membuat product", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate() {
    if (!editing) {
      return;
    }
    const payload = {
      name: editing.name.trim(),
      category: editing.category.trim(),
      status: editing.status
    };
    if (!payload.name || !payload.category) {
      toast("Data belum lengkap", "Name dan category wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.updateProduct(editing.id, payload);
      toast("Product diperbarui", result.warning ?? result.data.name, "success");
      setEditing(null);
      await state.reload();
    } catch (error) {
      toast("Gagal memperbarui product", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(item: ProductItem) {
    if (!window.confirm(`Hapus product "${item.name}"?`)) {
      return;
    }
    try {
      const result = await mastersRepository.deleteProduct(item.id);
      toast("Product dihapus", result.warning ?? item.name, "success");
      await state.reload();
    } catch (error) {
      toast("Gagal menghapus product", error instanceof Error ? error.message : "Unknown error", "error");
    }
  }

  return (
    <section>
      <PageHeader title="Product Master" subtitle="CRUD master product. Akses dibatasi khusus Super Admin." />
      <Card className="mb-4 max-w-4xl">
        <p className="mb-3 font-display text-lg uppercase tracking-[0.08em] text-ink">Tambah Product</p>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Product Name</Label>
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          </div>
          <div>
            <Label>Category</Label>
            <Input value={form.category} onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))} />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as ProductForm["status"] }))}>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </Select>
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => void handleCreate()} disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Tambah Product"}
          </Button>
        </div>
      </Card>
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.name} ${item.category} ${item.status}`} />
      </ResourceState>

      <Dialog open={Boolean(editing)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editing ? (
            <div className="space-y-3">
              <div>
                <Label>Product Name</Label>
                <Input value={editing.name} onChange={(event) => setEditing((prev) => (prev ? { ...prev, name: event.target.value } : prev))} />
              </div>
              <div>
                <Label>Category</Label>
                <Input value={editing.category} onChange={(event) => setEditing((prev) => (prev ? { ...prev, category: event.target.value } : prev))} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={editing.status} onChange={(event) => setEditing((prev) => (prev ? { ...prev, status: event.target.value as ProductItem["status"] } : prev))}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </Select>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={() => void handleUpdate()} disabled={isSubmitting}>
                  Simpan
                </Button>
                <Button variant="ghost" onClick={() => setEditing(null)} disabled={isSubmitting}>
                  Batal
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
