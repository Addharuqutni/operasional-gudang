export const ROLES = ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  PRODUKSI: "User Produksi",
  GUDANG: "User Gudang",
  DISTRIBUSI: "User Distribusi"
};
