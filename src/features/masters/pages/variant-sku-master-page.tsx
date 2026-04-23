import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Button, Card, DataTable, Dialog, DialogContent, DialogHeader, DialogTitle, Input, Label, Select } from "../../../components/ui";
import { useToast } from "../../../lib/use-toast";
import type { ProductItem, ProductVariantItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

interface VariantForm {
  productId: string;
  variantName: string;
  size: string;
  color: string;
  skuCode: string;
  unit: string;
}

const EMPTY_FORM: VariantForm = {
  productId: "",
  variantName: "",
  size: "",
  color: "",
  skuCode: "",
  unit: "pcs"
};

export function VariantSkuMasterPage() {
  const { toast } = useToast();
  const productsState = useAsyncResource(() => mastersRepository.adminProducts(), [] as ProductItem[]);
  const variantsState = useAsyncResource(() => mastersRepository.adminVariants(), [] as ProductVariantItem[]);

  const [form, setForm] = useState<VariantForm>(EMPTY_FORM);
  const [editing, setEditing] = useState<ProductVariantItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const warning = productsState.warning ?? variantsState.warning;
  const error = productsState.error ?? variantsState.error;
  const isLoading = productsState.isLoading || variantsState.isLoading;

  const columns = useMemo<ColumnDef<ProductVariantItem>[]>(
    () => [
      { accessorKey: "productName", header: "Product" },
      { accessorKey: "variantName", header: "Variant" },
      { accessorKey: "color", header: "Color" },
      { accessorKey: "size", header: "Size" },
      { accessorKey: "skuCode", header: "SKU Code" },
      { accessorKey: "unit", header: "Unit" },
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

  function normalizeFormPayload(value: VariantForm) {
    return {
      productId: value.productId,
      variantName: value.variantName.trim(),
      size: value.size.trim(),
      color: value.color.trim(),
      skuCode: value.skuCode.trim(),
      unit: value.unit.trim() || "pcs"
    };
  }

  function isInvalid(value: VariantForm) {
    const payload = normalizeFormPayload(value);
    return !payload.productId || !payload.variantName || !payload.size || !payload.color || !payload.skuCode;
  }

  async function handleCreate() {
    if (isInvalid(form)) {
      toast("Data belum lengkap", "Product, variant, size, color, dan SKU wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createVariant(normalizeFormPayload(form));
      toast("Variant dibuat", result.warning ?? result.data.skuCode, "success");
      setForm({
        ...EMPTY_FORM,
        productId: form.productId
      });
      await variantsState.reload();
    } catch (error) {
      toast("Gagal membuat variant", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate() {
    if (!editing) {
      return;
    }
    const payload: VariantForm = {
      productId: editing.productId,
      variantName: editing.variantName,
      size: editing.size,
      color: editing.color,
      skuCode: editing.skuCode,
      unit: editing.unit
    };

    if (isInvalid(payload)) {
      toast("Data belum lengkap", "Product, variant, size, color, dan SKU wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.updateVariant(editing.id, normalizeFormPayload(payload));
      toast("Variant diperbarui", result.warning ?? result.data.skuCode, "success");
      setEditing(null);
      await variantsState.reload();
    } catch (error) {
      toast("Gagal memperbarui variant", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(item: ProductVariantItem) {
    if (!window.confirm(`Hapus variant "${item.variantName}" dengan SKU "${item.skuCode}"?`)) {
      return;
    }
    try {
      const result = await mastersRepository.deleteVariant(item.id);
      toast("Variant dihapus", result.warning ?? item.skuCode, "success");
      await variantsState.reload();
    } catch (error) {
      toast("Gagal menghapus variant", error instanceof Error ? error.message : "Unknown error", "error");
    }
  }

  return (
    <section>
      <PageHeader title="Variant & SKU Master" subtitle="CRUD variant dan SKU code. Akses dibatasi khusus Super Admin." />
      <Card className="mb-4 max-w-5xl">
        <p className="mb-3 font-display text-lg uppercase tracking-[0.08em] text-ink">Tambah Variant + SKU</p>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Product</Label>
            <Select value={form.productId} onChange={(event) => setForm((prev) => ({ ...prev, productId: event.target.value }))}>
              <option value="">Pilih product</option>
              {productsState.data.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Variant Name</Label>
            <Input value={form.variantName} onChange={(event) => setForm((prev) => ({ ...prev, variantName: event.target.value }))} />
          </div>
          <div>
            <Label>SKU Code</Label>
            <Input value={form.skuCode} onChange={(event) => setForm((prev) => ({ ...prev, skuCode: event.target.value }))} />
          </div>
          <div>
            <Label>Color</Label>
            <Input value={form.color} onChange={(event) => setForm((prev) => ({ ...prev, color: event.target.value }))} />
          </div>
          <div>
            <Label>Size</Label>
            <Input value={form.size} onChange={(event) => setForm((prev) => ({ ...prev, size: event.target.value }))} />
          </div>
          <div>
            <Label>Unit</Label>
            <Input value={form.unit} onChange={(event) => setForm((prev) => ({ ...prev, unit: event.target.value }))} />
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => void handleCreate()} disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Tambah Variant"}
          </Button>
        </div>
      </Card>

      <ResourceState loading={isLoading} error={error} warning={warning} onRetry={variantsState.reload} empty={!variantsState.data.length}>
        <DataTable
          columns={columns}
          data={variantsState.data}
          getSearchValue={(item) => `${item.productName} ${item.variantName} ${item.skuCode} ${item.color} ${item.size}`}
        />
      </ResourceState>

      <Dialog open={Boolean(editing)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Variant & SKU</DialogTitle>
          </DialogHeader>
          {editing ? (
            <div className="space-y-3">
              <div>
                <Label>Product</Label>
                <Select value={editing.productId} onChange={(event) => setEditing((prev) => (prev ? { ...prev, productId: event.target.value } : prev))}>
                  {productsState.data.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Variant Name</Label>
                <Input value={editing.variantName} onChange={(event) => setEditing((prev) => (prev ? { ...prev, variantName: event.target.value } : prev))} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label>Color</Label>
                  <Input value={editing.color} onChange={(event) => setEditing((prev) => (prev ? { ...prev, color: event.target.value } : prev))} />
                </div>
                <div>
                  <Label>Size</Label>
                  <Input value={editing.size} onChange={(event) => setEditing((prev) => (prev ? { ...prev, size: event.target.value } : prev))} />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label>SKU Code</Label>
                  <Input value={editing.skuCode} onChange={(event) => setEditing((prev) => (prev ? { ...prev, skuCode: event.target.value } : prev))} />
                </div>
                <div>
                  <Label>Unit</Label>
                  <Input value={editing.unit} onChange={(event) => setEditing((prev) => (prev ? { ...prev, unit: event.target.value } : prev))} />
                </div>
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
