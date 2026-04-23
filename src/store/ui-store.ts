import { create } from "zustand";

export type StockViewMode = "BY_SKU" | "BY_LOCATION";

interface UiState {
  stockViewMode: StockViewMode;
  setStockViewMode: (mode: StockViewMode) => void;
}

export const useUiStore = create<UiState>((set) => ({
  stockViewMode: "BY_SKU",
  setStockViewMode: (mode) => set({ stockViewMode: mode })
}));
