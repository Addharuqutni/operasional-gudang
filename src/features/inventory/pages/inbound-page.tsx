import { useEffect, useState } from "react";
import { inventoryRepository, mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Button, Card, Input, Label, Select } from "../../../components/ui";
import { PERMISSIONS } from "../../../constants/permissions";
import { useAccess } from "../../auth/access";
import { useToast } from "../../../lib/use-toast";
import { validateInbound } from "../validation";
import type { LocationItem, SkuItem } from "../../../types/domain";

export function InboundPage() {
  const { can } = useAccess();
  const { toast } = useToast();

  const [skus, setSkus] = useState<SkuItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [skuId, setSkuId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [qty, setQty] = useState(0);
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastCode, setLastCode] = useState("");
  const [warning, setWarning] = useState<string | undefined>();

  useEffect(() => {
    let mounted = true;

    async function loadMaster() {
      try {
        const [skuRes, locationRes] = await Promise.all([mastersRepository.skus(), mastersRepository.locations()]);
        if (!mounted) return;
        setSkus(skuRes.data);
        setLocations(locationRes.data.filter((item) => item.status === "ACTIVE"));
        setSkuId(skuRes.data[0]?.id ?? "");
        setLocationId(locationRes.data.find((item) => item.status === "ACTIVE")?.id ?? "");
        setWarning(skuRes.warning ?? locationRes.warning);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Gagal memuat master data.");
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    }

    void loadMaster();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit() {
    const payload = { skuId, locationId, qty };
    const validation = validateInbound(payload);
    if (validation) {
      setError(validation);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await inventoryRepository.createInbound({ ...payload, note });
      setLastCode(result.data.transactionCode);
      toast("Inbound berhasil diposting", result.warning ?? result.data.transactionCode, "success");
      setQty(0);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal submit inbound.");
    } finally {
      setIsLoading(false);
    }
  }

  if (isBootstrapping) {
    return <div className="text-sm text-muted">Memuat data inbound...</div>;
  }

  return (
    <section>
      <PageHeader title="Inbound Transaction" subtitle="Input barang masuk produksi ke lokasi final secara cepat dan tervalidasi." />

      <Card className="max-w-3xl">
        {warning ? <p className="mb-3 text-xs text-warning">{warning}</p> : null}
        {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>SKU</Label>
            <Select value={skuId} onChange={(event) => setSkuId(event.target.value)}>
              {skus.map((sku) => (
                <option key={sku.id} value={sku.id}>
                  {sku.code} - {sku.variantName}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Lokasi Tujuan</Label>
            <Select value={locationId} onChange={(event) => setLocationId(event.target.value)}>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.warehouseCode} / {loc.locationCode}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Quantity</Label>
            <Input type="number" min={0} value={qty} onChange={(event) => setQty(Number(event.target.value))} />
          </div>
          <div>
            <Label>Catatan</Label>
            <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="opsional" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button onClick={handleSubmit} disabled={!can(PERMISSIONS.INBOUND_CREATE) || isLoading}>
            {isLoading ? "Memproses..." : "Submit Inbound"}
          </Button>
          {lastCode ? <span className="text-xs text-signal">Berhasil posting {lastCode}</span> : null}
        </div>
      </Card>
    </section>
  );
}
