import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card } from "../../../components/ui";
import { ROLE_LABEL, type Role } from "../../../constants/roles";
import { mastersRepository } from "../../../api/repositories";
import type { RolePermissionMatrixItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";
import { useToast } from "../../../lib/use-toast";

export function RolePermissionsPage() {
  const { toast } = useToast();
  const rolesState = useAsyncResource(() => mastersRepository.adminRoles(), [] as Role[]);
  const permissionsState = useAsyncResource(() => mastersRepository.adminPermissions(), [] as string[]);
  const matrixState = useAsyncResource(() => mastersRepository.adminRolePermissions(), [] as RolePermissionMatrixItem[]);

  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [savingRole, setSavingRole] = useState<Role | null>(null);

  const loading = rolesState.isLoading || permissionsState.isLoading || matrixState.isLoading;
  const error = rolesState.error ?? permissionsState.error ?? matrixState.error;
  const warning = rolesState.warning ?? permissionsState.warning ?? matrixState.warning;

  useEffect(() => {
    if (!matrixState.data.length) {
      return;
    }
    const next: Record<string, string[]> = {};
    for (const item of matrixState.data) {
      next[item.role] = [...item.permissions];
    }
    setDraft(next);
  }, [matrixState.data]);

  const matrixByRole = useMemo(() => {
    const map = new Map<Role, string[]>();
    for (const role of rolesState.data) {
      map.set(role, draft[role] ?? []);
    }
    return map;
  }, [draft, rolesState.data]);

  function togglePermission(role: Role, permission: string) {
    setDraft((prev) => {
      const current = prev[role] ?? [];
      const exists = current.includes(permission);
      return {
        ...prev,
        [role]: exists ? current.filter((item) => item !== permission) : [...current, permission]
      };
    });
  }

  async function handleSave(role: Role) {
    setSavingRole(role);
    try {
      const selected = Array.from(new Set(draft[role] ?? []));
      const result = await mastersRepository.updateRolePermissions(role, selected);
      toast("Permission role diperbarui", result.warning ?? role, "success");
      await matrixState.reload();
    } catch (error) {
      toast("Gagal memperbarui role permission", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setSavingRole(null);
    }
  }

  function resetRole(role: Role) {
    const source = matrixState.data.find((item) => item.role === role)?.permissions ?? [];
    setDraft((prev) => ({
      ...prev,
      [role]: [...source]
    }));
  }

  async function reloadAll() {
    await Promise.all([rolesState.reload(), permissionsState.reload(), matrixState.reload()]);
  }

  return (
    <section>
      <PageHeader title="Role & Permissions" subtitle="Kelola matriks role-permission dari backend. Akses dibatasi khusus Super Admin." />
      <ResourceState loading={loading} error={error} warning={warning} onRetry={reloadAll} empty={!rolesState.data.length}>
        <div className="grid gap-3 md:grid-cols-2">
          {rolesState.data.map((role) => (
            <Card key={role}>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-xl uppercase tracking-[0.08em]">{ROLE_LABEL[role]}</p>
                <Badge tone="neutral">{(matrixByRole.get(role) ?? []).length} permission</Badge>
              </div>
              <div className="max-h-72 space-y-2 overflow-auto rounded border border-border/70 p-3">
                {permissionsState.data.map((permission) => {
                  const checked = (matrixByRole.get(role) ?? []).includes(permission);
                  return (
                    <label key={`${role}-${permission}`} className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#f0642f]"
                        checked={checked}
                        onChange={() => togglePermission(role, permission)}
                      />
                      <span>{permission}</span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <Button className="h-9 px-3 text-xs" onClick={() => void handleSave(role)} disabled={savingRole === role}>
                  {savingRole === role ? "Menyimpan..." : "Simpan"}
                </Button>
                <Button variant="ghost" className="h-9 px-3 text-xs" onClick={() => resetRole(role)} disabled={savingRole === role}>
                  Reset
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </ResourceState>
    </section>
  );
}
