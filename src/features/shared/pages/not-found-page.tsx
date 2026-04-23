import { NavLink } from "react-router-dom";
import { APP_ROUTES } from "../../../constants/routes";
import { Card } from "../../../components/ui";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-4 text-center text-ink">
      <Card className="max-w-md">
        <h1 className="font-display text-4xl uppercase tracking-[0.08em]">404</h1>
        <p className="mt-2 text-sm text-muted">Halaman tidak ditemukan.</p>
        <NavLink to={APP_ROUTES.DASHBOARD} className="mt-4 inline-block text-sm text-accent hover:underline">
          Kembali ke dashboard
        </NavLink>
      </Card>
    </div>
  );
}
