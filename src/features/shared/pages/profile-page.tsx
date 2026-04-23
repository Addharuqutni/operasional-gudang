import { useState } from "react";
import { PageHeader } from "../../../components/shared/page-header";
import { Button, Card, Input, Label } from "../../../components/ui";
import { useToast } from "../../../lib/use-toast";
import { useAuthStore } from "../../../store/auth-store";

export function ProfilePage() {
  const user = useAuthStore((state) => state.currentUser);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const { toast } = useToast();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  return (
    <section>
      <PageHeader title="Profile Account" subtitle="Kelola profil user internal untuk kebutuhan operasional harian." />
      <Card className="max-w-2xl">
        <div className="grid gap-4">
          <div>
            <Label>Nama</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div>
            <Label>Role</Label>
            <Input value={user?.role ?? ""} disabled />
          </div>
        </div>

        <Button
          className="mt-4"
          onClick={() => {
            updateProfile({ name, email });
            toast("Profile diperbarui", "Perubahan profil tersimpan lokal.", "success");
          }}
        >
          Simpan Perubahan
        </Button>
      </Card>
    </section>
  );
}
