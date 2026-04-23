import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authRepository } from "../../../api/repositories";
import { APP_ROUTES } from "../../../constants/routes";
import { useToast } from "../../../lib/use-toast";
import { useAuthStore } from "../../../store/auth-store";
import { Button, Card, Input, Label } from "../../../components/ui";

export function LoginPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const loginStore = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      const result = await authRepository.login({ email, password });
      loginStore(result.data);
      toast("Login berhasil", result.warning, "success");
      navigate(APP_ROUTES.DASHBOARD);
    } catch (error) {
      toast("Login gagal", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090d10] p-4 text-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(233,95,45,0.18),transparent_40%),radial-gradient(circle_at_85%_80%,rgba(15,165,140,0.2),transparent_33%)]" />
      <Card className="relative w-full max-w-3xl border-white/10 bg-[#0f1418]/95">
        <div className="grid gap-8 md:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Warehouse Internal Control</p>
            <h1 className="mt-2 font-display text-5xl uppercase leading-[0.9] tracking-[0.05em] text-white">
              Dashboard Gudang
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Frontend Core V1 PRD-Complete: role-based workflow, operasi inventaris, approval, audit, dan reports.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface/40 p-4">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="contoh: admin@gudang.local"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <Label className="mt-4" htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Masukkan password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <Button className="mt-5 w-full" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Memproses..." : "Masuk Dashboard"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
