import { useEffect, useMemo, useState } from "react";
import { inventoryRepository, mastersRepository, stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, Input, Label, Select } from "../../../components/ui";
import { PERMISSIONS } from "../../../constants/permissions";
import { useAccess } from "../../auth/access";
import { useToast } from "../../../lib/use-toast";
import type { OutboundLinePayload, SkuItem, StockByLocationItem } from "../../../types/domain";
import { validateOutbound } from "../validation";

interface EditableLine extends OutboundLinePayload {
  id: string;
}

export function OutboundPage() {
  const { can } = useAccess();
  const { toast } = useToast();

  const [skus, setSkus] = useState<SkuItem[]>([]);
  const [stocks, setStocks] = useState<StockByLocationItem[]>([]);
  const [lines, setLines] = useState<EditableLine[]>([]);
  const [note, setNote] = useState("");
  const [warning, setWarning] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const [skuRes, stockRes] = await Promise.all([mastersRepository.skus(), stocksRepository.byLocation()]);
        if (!mounted) return;

        setSkus(skuRes.data);
        setStocks(stockRes.data);
        const firstSku = skuRes.data[0];
        const firstStock = stockRes.data.find((row) => row.skuId === firstSku?.id);
        if (firstSku && firstStock) {
          setLines([
            { id: "line-1", skuId: firstSku.id, sourceLocationCode: firstStock.locationCode, qty: 0 }
          ]);
        }

        setWarning(skuRes.warning ?? stockRes.warning);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data outbound.");
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  function addLine() {
    const firstSku = skus[0];
    const firstStock = stocks.find((row) => row.skuId === firstSku?.id);
    if (!firstSku || !firstStock) {
      return;
    }

    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        skuId: firstSku.id,
        sourceLocationCode: firstStock.locationCode,
        qty: 0
      }
    ]);
  }

  const submitPayload = useMemo<OutboundLinePayload[]>(
    () => lines.map(({ id, ...rest }) => rest),
    [lines]
  );

  async function handleSubmit() {
    const validation = validateOutbound(submitPayload, stocks);
    if (validation) {
      setError(validation);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await inventoryRepository.createOutbound({ lines: submitPayload, note });
      toast("Outbound berhasil diposting", result.warning ?? result.data.transactionCode, "success");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal submit outbound.");
    } finally {
      setIsLoading(false);
    }
  }

  if (isBootstrapping) {
    return <div className="text-sm text-muted">Memuat data outbound...</div>;
  }

  return (
    <section>
      <PageHeader title="Outbound Workspace" subtitle="Multi-line source location selection tanpa optimistic update." />

      <Card>
        {warning ? <p className="mb-3 text-xs text-warning">{warning}</p> : null}
        {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

        <div className="space-y-3">
          {lines.map((line) => {
            const skuOptions = skus;
            const sourceOptions = stocks.filter((stock) => stock.skuId === line.skuId);
            const selectedSource = sourceOptions.find((stock) => stock.locationCode === line.sourceLocationCode);

            return (
              <div key={line.id} className="rounded-md border border-border p-3">
                <div className="grid gap-3 md:grid-cols-4">
                  <div>
                    <Label>SKU</Label>
                    <Select
                      value={line.skuId}
                      onChange={(event) => {
                        const nextSku = event.target.value;
                        const nextSource = stocks.find((stock) => stock.skuId === nextSku)?.locationCode ?? "";
                        setLines((prev) =>
                          prev.map((item) =>
                            item.id === line.id ? { ...item, skuId: nextSku, sourceLocationCode: nextSource } : item
                          )
                        );
                      }}
                    >
                      {skuOptions.map((sku) => (
                        <option key={sku.id} value={sku.id}>
                          {sku.code}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <Label>Source Location</Label>
                    <Select
                      value={line.sourceLocationCode}
                      onChange={(event) =>
                        setLines((prev) =>
                          prev.map((item) =>
                            item.id === line.id ? { ...item, sourceLocationCode: event.target.value } : item
                          )
                        )
                      }
                    >
                      {sourceOptions.map((source) => (
                        <option key={`${line.id}-${source.locationCode}`} value={source.locationCode}>
                          {source.locationCode} ({source.qty} pcs)
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <Label>Qty</Label>
                    <Input
                      type="number"
                      min={0}
                      value={line.qty}
                      onChange={(event) =>
                        setLines((prev) =>
                          prev.map((item) =>
                            item.id === line.id ? { ...item, qty: Number(event.target.value) } : item
                          )
                        )
                      }
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <Button
                      variant="ghost"
                      className="h-10 flex-1"
                      disabled={lines.length === 1}
                      onClick={() => setLines((prev) => prev.filter((item) => item.id !== line.id))}
                    >
                      Hapus
                    </Button>
                    <Badge tone={selectedSource && line.qty > selectedSource.qty ? "danger" : "neutral"}>
                      Stok: {selectedSource?.qty ?? 0}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4">
          <Label>Catatan</Label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="opsional" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="ghost" onClick={addLine}>
            Tambah Line
          </Button>
          <Button onClick={handleSubmit} disabled={!can(PERMISSIONS.OUTBOUND_CREATE) || isLoading}>
            {isLoading ? "Memproses..." : "Submit Outbound"}
          </Button>
        </div>
      </Card>
    </section>
  );
}
