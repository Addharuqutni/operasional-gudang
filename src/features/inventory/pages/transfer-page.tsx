import { useEffect, useState } from "react";
import { inventoryRepository, mastersRepository, stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Button, Card, Input, Label, Select } from "../../../components/ui";
import { PERMISSIONS } from "../../../constants/permissions";
import { useAccess } from "../../auth/access";
import { useToast } from "../../../lib/use-toast";
import type { LocationItem, SkuItem } from "../../../types/domain";
import { validateTransfer } from "../validation";

export function TransferPage() {
  const { can } = useAccess();
  const { toast } = useToast();

  const [skus, setSkus] = useState<SkuItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);

  const [skuId, setSkuId] = useState("");
  const [sourceLocationCode, setSourceLocationCode] = useState("");
  const [destinationLocationCode, setDestinationLocationCode] = useState("");
  const [qty, setQty] = useState(0);
  const [note, setNote] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const [skuRes, locationRes, stockRes] = await Promise.all([
          mastersRepository.skus(),
          mastersRepository.locations(),
          stocksRepository.byLocation()
        ]);

        if (!mounted) return;

        setSkus(skuRes.data);
        setLocations(locationRes.data.filter((loc) => loc.status === "ACTIVE"));

        const firstSku = skuRes.data[0];
        const sourceCandidate = stockRes.data.find((row) => row.skuId === firstSku?.id)?.locationCode ?? "";
        const destinationCandidate = locationRes.data.find((loc) => loc.locationCode !== sourceCandidate)?.locationCode ?? "";

        setSkuId(firstSku?.id ?? "");
        setSourceLocationCode(sourceCandidate);
        setDestinationLocationCode(destinationCandidate);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data transfer.");
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    }

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit() {
    const validation = validateTransfer({ skuId, sourceLocationCode, destinationLocationCode, qty });
    if (validation) {
      setError(validation);
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result = await inventoryRepository.createTransfer({
        skuId,
        sourceLocationCode,
        destinationLocationCode,
        qty,
        note
      });
      toast("Transfer berhasil", result.warning ?? result.data.transactionCode, "success");
      setQty(0);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal submit transfer.");
    } finally {
      setIsLoading(false);
    }
  }

  if (isBootstrapping) {
    return <div className="text-sm text-muted">Memuat data transfer...</div>;
  }

  return (
    <section>
      <PageHeader title="Transfer Stok" subtitle="Perpindahan stok antar lokasi dengan validasi source/destination dan quantity." />
      <Card className="max-w-3xl">
        {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>SKU</Label>
            <Select value={skuId} onChange={(event) => setSkuId(event.target.value)}>
              {skus.map((sku) => (
                <option key={sku.id} value={sku.id}>
                  {sku.code}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Qty</Label>
            <Input type="number" min={0} value={qty} onChange={(event) => setQty(Number(event.target.value))} />
          </div>

          <div>
            <Label>Source Location</Label>
            <Select value={sourceLocationCode} onChange={(event) => setSourceLocationCode(event.target.value)}>
              {locations.map((loc) => (
                <option key={`source-${loc.id}`} value={loc.locationCode}>
                  {loc.locationCode}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Destination Location</Label>
            <Select value={destinationLocationCode} onChange={(event) => setDestinationLocationCode(event.target.value)}>
              {locations.map((loc) => (
                <option key={`dest-${loc.id}`} value={loc.locationCode}>
                  {loc.locationCode}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Label>Catatan</Label>
            <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="opsional" />
          </div>
        </div>

        <Button className="mt-4" onClick={handleSubmit} disabled={!can(PERMISSIONS.TRANSFER_CREATE) || isLoading}>
          {isLoading ? "Memproses..." : "Submit Transfer"}
        </Button>
      </Card>
    </section>
  );
}
