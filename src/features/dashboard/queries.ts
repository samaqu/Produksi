import "server-only";

import { getMaterialCatalog } from "@/features/materials/queries";
import { listMovements } from "@/features/mutations/queries";

export async function getDashboardData() {
  const [catalog, recentMovements] = await Promise.all([
    getMaterialCatalog(),
    listMovements(5),
  ]);

  return {
    catalog,
    recentMovements,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
