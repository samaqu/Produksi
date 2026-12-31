import type { UserRole } from "@/db/schema";

export type Role = UserRole;

export type CurrentUser = {
  id: string;
  name: string;
  initials: string;
  role: Role;
  roleLabel: string;
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin · bisa input",
  owner: "Owner · bisa input",
  viewer: "Lihat saja",
};

export function canInput(role: Role): boolean {
  return role === "admin" || role === "owner";
}

export function canManageSettings(role: Role): boolean {
  return role === "admin";
}
