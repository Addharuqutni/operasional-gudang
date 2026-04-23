import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "../app/app-routes";
import { useAuthStore } from "../store/auth-store";

describe("Smoke routing + RBAC", () => {
  it("redirects to login when unauthenticated", async () => {
    useAuthStore.setState({ isAuthenticated: false, currentUser: null });

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(await screen.findByText("Dashboard Gudang")).toBeInTheDocument();
  });

  it("redirects forbidden master route for PRODUKSI", async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      currentUser: {
        id: "u-prod",
        name: "Rina Produksi",
        email: "rina@local",
        role: "PRODUKSI",
        permissions: ["dashboard:view", "inbound:create", "history:inbound:view", "sku_lookup:view", "stocks:view", "profile:view", "profile:update"]
      }
    });

    render(
      <MemoryRouter initialEntries={["/master-products"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Operational Dashboard")).toBeInTheDocument();
    });
  });

  it("keeps master route restricted to super admin even when permission exists", async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      currentUser: {
        id: "u-gudang",
        name: "Budi Gudang",
        email: "budi@local",
        role: "GUDANG",
        permissions: ["dashboard:view", "master:product:view", "profile:view"]
      }
    });

    render(
      <MemoryRouter initialEntries={["/master-products"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Operational Dashboard")).toBeInTheDocument();
    });
  });
});
