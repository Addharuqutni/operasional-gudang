import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "../../../components/ui";
import { useToast } from "../../../lib/use-toast";
import type { LocationItem, WarehouseItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

interface WarehouseForm {
  code: string;
  name: string;
}

interface LocationForm {
  warehouseId: string;
  locationCode: string;
  status: "ACTIVE" | "HOLD";
  capacity: number;
}

const EMPTY_WAREHOUSE_FORM: WarehouseForm = {
  code: "",
  name: ""
};

const EMPTY_LOCATION_FORM: LocationForm = {
  warehouseId: "",
  locationCode: "",
  status: "ACTIVE",
  capacity: 0
};

export function WarehouseLocationsPage() {
  const { toast } = useToast();
  const warehousesState = useAsyncResource(() => mastersRepository.adminWarehouses(), [] as WarehouseItem[]);
  const locationsState = useAsyncResource(() => mastersRepository.adminLocations(), [] as LocationItem[]);

  const [activeTab, setActiveTab] = useState<"warehouse" | "location">("warehouse");
  const [warehouseForm, setWarehouseForm] = useState<WarehouseForm>(EMPTY_WAREHOUSE_FORM);
  const [locationForm, setLocationForm] = useState<LocationForm>(EMPTY_LOCATION_FORM);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseItem | null>(null);
  const [editingLocation, setEditingLocation] = useState<LocationItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loading = warehousesState.isLoading || locationsState.isLoading;
  const error = warehousesState.error ?? locationsState.error;
  const warning = warehousesState.warning ?? locationsState.warning;

  const warehouseColumns = useMemo<ColumnDef<WarehouseItem>[]>(
    () => [
      { accessorKey: "code", header: "Code" },
      { accessorKey: "name", header: "Name" },
      {
        id: "actions",
        header: "Aksi",
        cell: (ctx) => (
          <div className="flex gap-2">
            <Button variant="ghost" className="h-8 px-3 text-xs" onClick={() => setEditingWarehouse(ctx.row.original)}>
              Edit
            </Button>
            <Button
              variant="destructive"
              className="h-8 px-3 text-xs"
              onClick={() => {
                void handleDeleteWarehouse(ctx.row.original);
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

  const locationColumns = useMemo<ColumnDef<LocationItem>[]>(
    () => [
      { accessorKey: "warehouseCode", header: "Warehouse" },
      { accessorKey: "locationCode", header: "Location Code" },
      { accessorKey: "capacity", header: "Capacity" },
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
            <Button variant="ghost" className="h-8 px-3 text-xs" onClick={() => setEditingLocation(ctx.row.original)}>
              Edit
            </Button>
            <Button
              variant="destructive"
              className="h-8 px-3 text-xs"
              onClick={() => {
                void handleDeleteLocation(ctx.row.original);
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

  async function refreshAll() {
    await Promise.all([warehousesState.reload(), locationsState.reload()]);
  }

  async function handleCreateWarehouse() {
    const payload = {
      code: warehouseForm.code.trim(),
      name: warehouseForm.name.trim()
    };
    if (!payload.code || !payload.name) {
      toast("Data warehouse belum lengkap", "Code dan name wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createWarehouse(payload);
      toast("Warehouse dibuat", result.warning ?? result.data.code, "success");
      setWarehouseForm(EMPTY_WAREHOUSE_FORM);
      await refreshAll();
    } catch (error) {
      toast("Gagal membuat warehouse", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdateWarehouse() {
    if (!editingWarehouse) {
      return;
    }
    const payload = {
      code: editingWarehouse.code.trim(),
      name: editingWarehouse.name.trim()
    };
    if (!payload.code || !payload.name) {
      toast("Data warehouse belum lengkap", "Code dan name wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.updateWarehouse(editingWarehouse.id, payload);
      toast("Warehouse diperbarui", result.warning ?? result.data.code, "success");
      setEditingWarehouse(null);
      await refreshAll();
    } catch (error) {
      toast("Gagal memperbarui warehouse", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteWarehouse(item: WarehouseItem) {
    if (!window.confirm(`Hapus warehouse "${item.code}"?`)) {
      return;
    }
    try {
      const result = await mastersRepository.deleteWarehouse(item.id);
      toast("Warehouse dihapus", result.warning ?? item.code, "success");
      await refreshAll();
    } catch (error) {
      toast("Gagal menghapus warehouse", error instanceof Error ? error.message : "Unknown error", "error");
    }
  }

  async function handleCreateLocation() {
    const payload = {
      warehouseId: locationForm.warehouseId,
      locationCode: locationForm.locationCode.trim(),
      status: locationForm.status,
      capacity: Number(locationForm.capacity)
    };

    if (!payload.warehouseId || !payload.locationCode || Number.isNaN(payload.capacity) || payload.capacity < 0) {
      toast("Data lokasi belum lengkap", "Warehouse, location code, dan capacity valid wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createLocation(payload);
      toast("Lokasi dibuat", result.warning ?? result.data.locationCode, "success");
      setLocationForm({
        ...EMPTY_LOCATION_FORM,
        warehouseId: locationForm.warehouseId
      });
      await refreshAll();
    } catch (error) {
      toast("Gagal membuat lokasi", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdateLocation() {
    if (!editingLocation) {
      return;
    }
    const payload = {
      warehouseId: editingLocation.warehouseId,
      locationCode: editingLocation.locationCode.trim(),
      status: editingLocation.status,
      capacity: Number(editingLocation.capacity)
    };
    if (!payload.warehouseId || !payload.locationCode || Number.isNaN(payload.capacity) || payload.capacity < 0) {
      toast("Data lokasi belum lengkap", "Warehouse, location code, dan capacity valid wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.updateLocation(editingLocation.id, payload);
      toast("Lokasi diperbarui", result.warning ?? result.data.locationCode, "success");
      setEditingLocation(null);
      await refreshAll();
    } catch (error) {
      toast("Gagal memperbarui lokasi", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteLocation(item: LocationItem) {
    if (!window.confirm(`Hapus lokasi "${item.locationCode}"?`)) {
      return;
    }
    try {
      const result = await mastersRepository.deleteLocation(item.id);
      toast("Lokasi dihapus", result.warning ?? item.locationCode, "success");
      await refreshAll();
    } catch (error) {
      toast("Gagal menghapus lokasi", error instanceof Error ? error.message : "Unknown error", "error");
    }
  }

  return (
    <section>
      <PageHeader title="Warehouse & Locations" subtitle="CRUD warehouse dan lokasi. Akses dibatasi khusus Super Admin." />
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "warehouse" | "location")}>
        <TabsList>
          <TabsTrigger value="warehouse">Warehouse</TabsTrigger>
          <TabsTrigger value="location">Location</TabsTrigger>
        </TabsList>

        <TabsContent value="warehouse" className="mt-4 space-y-4">
          <Card className="max-w-4xl">
            <p className="mb-3 font-display text-lg uppercase tracking-[0.08em] text-ink">Tambah Warehouse</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Warehouse Code</Label>
                <Input value={warehouseForm.code} onChange={(event) => setWarehouseForm((prev) => ({ ...prev, code: event.target.value }))} />
              </div>
              <div>
                <Label>Warehouse Name</Label>
                <Input value={warehouseForm.name} onChange={(event) => setWarehouseForm((prev) => ({ ...prev, name: event.target.value }))} />
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={() => void handleCreateWarehouse()} disabled={isSubmitting}>
                {isSubmitting ? "Memproses..." : "Tambah Warehouse"}
              </Button>
            </div>
          </Card>
          <ResourceState loading={loading} error={error} warning={warning} onRetry={refreshAll} empty={!warehousesState.data.length}>
            <DataTable columns={warehouseColumns} data={warehousesState.data} getSearchValue={(item) => `${item.code} ${item.name}`} />
          </ResourceState>
        </TabsContent>

        <TabsContent value="location" className="mt-4 space-y-4">
          <Card className="max-w-5xl">
            <p className="mb-3 font-display text-lg uppercase tracking-[0.08em] text-ink">Tambah Lokasi</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Warehouse</Label>
                <Select value={locationForm.warehouseId} onChange={(event) => setLocationForm((prev) => ({ ...prev, warehouseId: event.target.value }))}>
                  <option value="">Pilih warehouse</option>
                  {warehousesState.data.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} - {item.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Location Code</Label>
                <Input value={locationForm.locationCode} onChange={(event) => setLocationForm((prev) => ({ ...prev, locationCode: event.target.value }))} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={locationForm.status} onChange={(event) => setLocationForm((prev) => ({ ...prev, status: event.target.value as LocationForm["status"] }))}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="HOLD">HOLD</option>
                </Select>
              </div>
              <div>
                <Label>Capacity</Label>
                <Input
                  type="number"
                  min={0}
                  value={locationForm.capacity}
                  onChange={(event) => setLocationForm((prev) => ({ ...prev, capacity: Number(event.target.value) }))}
                />
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={() => void handleCreateLocation()} disabled={isSubmitting}>
                {isSubmitting ? "Memproses..." : "Tambah Lokasi"}
              </Button>
            </div>
          </Card>
          <ResourceState loading={loading} error={error} warning={warning} onRetry={refreshAll} empty={!locationsState.data.length}>
            <DataTable
              columns={locationColumns}
              data={locationsState.data}
              getSearchValue={(item) => `${item.warehouseCode} ${item.locationCode} ${item.status} ${item.capacity}`}
            />
          </ResourceState>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(editingWarehouse)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Warehouse</DialogTitle>
          </DialogHeader>
          {editingWarehouse ? (
            <div className="space-y-3">
              <div>
                <Label>Warehouse Code</Label>
                <Input value={editingWarehouse.code} onChange={(event) => setEditingWarehouse((prev) => (prev ? { ...prev, code: event.target.value } : prev))} />
              </div>
              <div>
                <Label>Warehouse Name</Label>
                <Input value={editingWarehouse.name} onChange={(event) => setEditingWarehouse((prev) => (prev ? { ...prev, name: event.target.value } : prev))} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={() => void handleUpdateWarehouse()} disabled={isSubmitting}>
                  Simpan
                </Button>
                <Button variant="ghost" onClick={() => setEditingWarehouse(null)} disabled={isSubmitting}>
                  Batal
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingLocation)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Location</DialogTitle>
          </DialogHeader>
          {editingLocation ? (
            <div className="space-y-3">
              <div>
                <Label>Warehouse</Label>
                <Select value={editingLocation.warehouseId} onChange={(event) => setEditingLocation((prev) => (prev ? { ...prev, warehouseId: event.target.value } : prev))}>
                  {warehousesState.data.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} - {item.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Location Code</Label>
                <Input value={editingLocation.locationCode} onChange={(event) => setEditingLocation((prev) => (prev ? { ...prev, locationCode: event.target.value } : prev))} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label>Status</Label>
                  <Select value={editingLocation.status} onChange={(event) => setEditingLocation((prev) => (prev ? { ...prev, status: event.target.value as LocationItem["status"] } : prev))}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="HOLD">HOLD</option>
                  </Select>
                </div>
                <div>
                  <Label>Capacity</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editingLocation.capacity}
                    onChange={(event) => setEditingLocation((prev) => (prev ? { ...prev, capacity: Number(event.target.value) } : prev))}
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={() => void handleUpdateLocation()} disabled={isSubmitting}>
                  Simpan
                </Button>
                <Button variant="ghost" onClick={() => setEditingLocation(null)} disabled={isSubmitting}>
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
