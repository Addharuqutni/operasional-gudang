import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, DataTable, Dialog, DialogContent, DialogHeader, DialogTitle, Input, Label, Select } from "../../../components/ui";
import { ROLE_LABEL, ROLES, type Role } from "../../../constants/roles";
import { useToast } from "../../../lib/use-toast";
import type { UserItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

interface UserForm {
  name: string;
  email: string;
  password: string;
  role: Role;
  status: "ACTIVE" | "INACTIVE";
}

const EMPTY_FORM: UserForm = {
  name: "",
  email: "",
  password: "",
  role: "PRODUKSI",
  status: "ACTIVE"
};

export function UserManagementPage() {
  const state = useAsyncResource(() => mastersRepository.adminUsers(), [] as UserItem[]);
  const { toast } = useToast();

  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [editing, setEditing] = useState<UserItem | null>(null);
  const [editPassword, setEditPassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const columns = useMemo<ColumnDef<UserItem>[]>(
    () => [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "email", header: "Email" },
      {
        accessorKey: "role",
        header: "Role",
        cell: (ctx) => ROLE_LABEL[ctx.row.original.role]
      },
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

  function isValidPayload(value: UserForm) {
    return value.name.trim().length > 0 && value.email.trim().length > 0 && value.email.includes("@") && value.password.length >= 8;
  }

  async function handleCreate() {
    if (!isValidPayload(form)) {
      toast("Data user belum valid", "Name, email valid, dan password minimal 8 karakter wajib diisi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        status: form.status
      });
      toast("User dibuat", result.warning ?? result.data.email, "success");
      setForm(EMPTY_FORM);
      setShowCreatePassword(false);
      await state.reload();
    } catch (error) {
      toast("Gagal membuat user", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate() {
    if (!editing) {
      return;
    }
    if (!editing.name.trim() || !editing.email.trim() || !editing.email.includes("@")) {
      toast("Data user belum valid", "Name dan email valid wajib diisi.", "warning");
      return;
    }
    if (editPassword && editPassword.length < 8) {
      toast("Password belum valid", "Password baru minimal 8 karakter.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.updateUser(editing.id, {
        name: editing.name.trim(),
        email: editing.email.trim(),
        ...(editPassword ? { password: editPassword } : {}),
        role: editing.role,
        status: editing.status
      });
      toast("User diperbarui", result.warning ?? result.data.email, "success");
      setEditing(null);
      setEditPassword("");
      setShowEditPassword(false);
      await state.reload();
    } catch (error) {
      toast("Gagal memperbarui user", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(item: UserItem) {
    if (!window.confirm(`Hapus user "${item.email}"?`)) {
      return;
    }
    try {
      const result = await mastersRepository.deleteUser(item.id);
      toast("User dihapus", result.warning ?? item.email, "success");
      await state.reload();
    } catch (error) {
      toast("Gagal menghapus user", error instanceof Error ? error.message : "Unknown error", "error");
    }
  }

  return (
    <section>
      <PageHeader title="User Management" subtitle="CRUD user internal. Akses dibatasi khusus Super Admin." />
      <Card className="mb-4 max-w-5xl">
        <p className="mb-3 font-display text-lg uppercase tracking-[0.08em] text-ink">Tambah User</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Nama</Label>
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} />
          </div>
          <div>
            <Label>Password</Label>
            <div className="flex gap-2">
              <Input
                type={showCreatePassword ? "text" : "password"}
                value={form.password}
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                placeholder="Minimal 8 karakter"
              />
              <Button type="button" variant="ghost" onClick={() => setShowCreatePassword((prev) => !prev)}>
                {showCreatePassword ? "Sembunyikan" : "Lihat"}
              </Button>
            </div>
          </div>
          <div>
            <Label>Role</Label>
            <Select value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as Role }))}>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as UserForm["status"] }))}>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </Select>
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => void handleCreate()} disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Tambah User"}
          </Button>
        </div>
      </Card>

      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.name} ${item.email} ${item.role}`} />
      </ResourceState>

      <Dialog open={Boolean(editing)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {editing ? (
            <div className="space-y-3">
              <div>
                <Label>Nama</Label>
                <Input value={editing.name} onChange={(event) => setEditing((prev) => (prev ? { ...prev, name: event.target.value } : prev))} />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={editing.email} onChange={(event) => setEditing((prev) => (prev ? { ...prev, email: event.target.value } : prev))} />
              </div>
              <div>
                <Label>Password Baru (Opsional)</Label>
                <div className="flex gap-2">
                  <Input
                    type={showEditPassword ? "text" : "password"}
                    value={editPassword}
                    onChange={(event) => setEditPassword(event.target.value)}
                    placeholder="Kosongkan jika tidak diubah"
                  />
                  <Button type="button" variant="ghost" onClick={() => setShowEditPassword((prev) => !prev)}>
                    {showEditPassword ? "Sembunyikan" : "Lihat"}
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label>Role</Label>
                  <Select value={editing.role} onChange={(event) => setEditing((prev) => (prev ? { ...prev, role: event.target.value as Role } : prev))}>
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABEL[role]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={editing.status} onChange={(event) => setEditing((prev) => (prev ? { ...prev, status: event.target.value as UserItem["status"] } : prev))}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </Select>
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
