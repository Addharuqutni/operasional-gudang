import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Boxes,
  Building,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  History,
  KeyRound,
  LayoutDashboard,
  LineChart,
  ListChecks,
  LogOut,
  MapPinned,
  ScrollText,
  Search,
  Shapes,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  Users,
  Warehouse,
  Wrench
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { authRepository } from "../../api/repositories";
import { NAV_ITEMS, type NavSection } from "../../constants/navigation";
import { ROLE_LABEL } from "../../constants/roles";
import { APP_ROUTES } from "../../constants/routes";
import { useToast } from "../../lib/use-toast";
import { useAuthStore } from "../../store/auth-store";
import { Badge, Button, Select } from "../../components/ui";
import { cn } from "../../lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Warehouse,
  Search,
  ArrowDownToLine,
  History,
  ArrowUpFromLine,
  ListChecks,
  ArrowLeftRight,
  MapPinned,
  ClipboardList,
  ClipboardCheck,
  TriangleAlert,
  Wrench,
  ScrollText,
  ShieldCheck,
  FileClock,
  LineChart,
  Boxes,
  Shapes,
  Building,
  Users,
  KeyRound,
  UserRound
};

const SECTIONS: NavSection[] = ["OPERASI", "MASTER", "KONTROL", "AKUN"];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { currentUser, logout, hasPermission } = useAuthStore((state) => ({
    currentUser: state.currentUser,
    logout: state.logout,
    hasPermission: state.hasPermission
  }));

  if (!currentUser) {
    return null;
  }

  const navItems = NAV_ITEMS.filter(
    (item) => item.roles.includes(currentUser.role) && hasPermission(item.permission)
  );

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const result = await authRepository.logout();
      if (result.warning) {
        toast("Logout lokal", result.warning, "warning");
      }
    } catch (error) {
      toast("Logout API gagal", error instanceof Error ? error.message : "Unknown error", "warning");
    } finally {
      logout();
      navigate(APP_ROUTES.LOGIN);
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface bg-grid bg-[size:24px_24px] text-ink">
      <div className="grid min-h-screen md:grid-cols-[280px_1fr]">
        <aside className="hidden border-r border-border bg-[#0d1215] p-5 md:block">
          <div className="mb-8">
            <p className="font-display text-2xl uppercase tracking-[0.12em] text-white">Gudang OPS</p>
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted">Industrial Inventory Console</p>
          </div>

          {SECTIONS.map((section) => {
            const sectionItems = navItems.filter((item) => item.section === section);
            if (!sectionItems.length) {
              return null;
            }
            return (
              <div key={section} className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{section}</p>
                <div className="space-y-1">
                  {sectionItems.map((item) => {
                    const Icon = ICONS[item.icon] ?? LayoutDashboard;
                    return (
                      <NavLink
                        key={item.route}
                        to={item.route}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-2 rounded-md border border-transparent px-3 py-2 text-sm font-medium transition-colors",
                            isActive
                              ? "border-accent/60 bg-accent/15 text-[#ffd5c7]"
                              : "text-muted hover:border-border hover:bg-white/5 hover:text-ink"
                          )
                        }
                      >
                        <Icon size={16} />
                        {item.title}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        <div className="flex min-h-screen flex-col">
          <header className="border-b border-border bg-[#0f1418]/90 px-4 py-3 backdrop-blur md:px-8">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">Role Active</p>
                <p className="font-display text-xl uppercase tracking-[0.08em]">{ROLE_LABEL[currentUser.role]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  className="h-9 min-w-[210px] md:hidden"
                  value={location.pathname}
                  onChange={(event) => navigate(event.target.value)}
                >
                  {navItems.map((item) => (
                    <option key={item.route} value={item.route}>
                      {item.title}
                    </option>
                  ))}
                </Select>
                <Badge tone="neutral">{currentUser.name}</Badge>
                <Button
                  variant="ghost"
                  className="h-9 px-3"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                >
                  <LogOut size={15} />
                  <span className="ml-1">{isLoggingOut ? "Memproses..." : "Keluar"}</span>
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-5 md:px-8 md:py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
