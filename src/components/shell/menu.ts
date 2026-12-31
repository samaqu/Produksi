import type { IconName } from "@/components/ui/icons";

export type MenuGroup = { label: string; short: string; icon: IconName; items: { href: string; label: string; icon: IconName }[] };

/** Nama dan urutan empat kelompok pertama sama dengan tab di sheet Rekap Stok Kain Samaqu. */
export const MENU: MenuGroup[] = [
  {
    label: "Stok baju",
    short: "Stok",
    icon: "package",
    items: [
      { href: "/", label: "Beranda", icon: "home" },
      { href: "/stok", label: "Dashboard Stok", icon: "package" },
      { href: "/stok-size", label: "Stok per Size", icon: "scale" },
    ],
  },
  {
    label: "Produksi",
    short: "Produksi",
    icon: "calendar",
    items: [
      { href: "/input-jadwal", label: "Input Jadwal", icon: "pencil" },
      { href: "/jadwal", label: "Jadwal Cetak", icon: "printer" },
      { href: "/finishing", label: "Cek Finishing", icon: "check-circle" },
      { href: "/rekap-produksi", label: "Rekap Produksi", icon: "calendar" },
    ],
  },
  {
    label: "Kain",
    short: "Kain",
    icon: "tag",
    items: [
      { href: "/kain", label: "Stok Kain", icon: "tag" },
      { href: "/spek-kain", label: "Spek Kain", icon: "info" },
      { href: "/roll", label: "Roll", icon: "ring" },
    ],
  },
  {
    label: "Data dan rekap",
    short: "Rekap",
    icon: "doc",
    items: [
      { href: "/stok-rak", label: "Stok Rak", icon: "box" },
      { href: "/jadwal-potong", label: "Jadwal Potong", icon: "calendar" },
      { href: "/warna", label: "Komponen", icon: "grid" },
      { href: "/ringkasan-stok", label: "Ringkasan Stok", icon: "doc" },
      { href: "/rekap-wip", label: "Rekap WIP", icon: "clock" },
    ],
  },
  {
    label: "Tambahan di web",
    short: "Lainnya",
    icon: "sliders",
    items: [
      { href: "/aksesoris", label: "Pasang Aksesoris", icon: "ring" },
      { href: "/bahan", label: "Bahan per Pcs", icon: "flask" },
      { href: "/material", label: "Stok Material", icon: "box" },
      { href: "/mutasi", label: "Mutasi Stok", icon: "swap" },
      { href: "/pengeluaran", label: "Pengeluaran", icon: "receipt" },
      { href: "/mesin", label: "Mesin", icon: "wrench" },
      { href: "/pengaturan", label: "Pengaturan", icon: "sliders" },
    ],
  },
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function activeGroup(pathname: string): MenuGroup | undefined {
  return MENU.find((group) => group.items.some((item) => isActive(pathname, item.href)));
}
