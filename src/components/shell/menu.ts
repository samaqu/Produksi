import type { IconName } from "@/components/ui/icons";

export type MenuGroup = { label: string; short: string; icon: IconName; items: { href: string; label: string }[] };

/** Nama dan urutan empat kelompok pertama sama dengan tab di sheet Rekap Stok Kain Samaqu. */
export const MENU: MenuGroup[] = [
  {
    label: "Stok baju",
    short: "Stok",
    icon: "package",
    items: [
      { href: "/", label: "Beranda" },
      { href: "/stok", label: "Dashboard Stok" },
      { href: "/stok-size", label: "Stok per Size" },
    ],
  },
  {
    label: "Produksi",
    short: "Produksi",
    icon: "calendar",
    items: [
      { href: "/input-jadwal", label: "Input Jadwal" },
      { href: "/jadwal", label: "Jadwal Cetak" },
      { href: "/finishing", label: "Cek Finishing" },
      { href: "/rekap-produksi", label: "Rekap Produksi" },
    ],
  },
  {
    label: "Kain",
    short: "Kain",
    icon: "tag",
    items: [
      { href: "/kain", label: "Stok Kain" },
      { href: "/spek-kain", label: "Spek Kain" },
      { href: "/roll", label: "Roll" },
    ],
  },
  {
    label: "Data dan rekap",
    short: "Rekap",
    icon: "doc",
    items: [
      { href: "/stok-rak", label: "Stok Rak" },
      { href: "/jadwal-potong", label: "Jadwal Potong" },
      { href: "/warna", label: "Komponen" },
      { href: "/ringkasan-stok", label: "Ringkasan Stok" },
      { href: "/rekap-wip", label: "Rekap WIP" },
    ],
  },
  {
    label: "Tambahan di web",
    short: "Lainnya",
    icon: "sliders",
    items: [
      { href: "/aksesoris", label: "Pasang Aksesoris" },
      { href: "/bahan", label: "Bahan per Pcs" },
      { href: "/material", label: "Stok Material" },
      { href: "/mutasi", label: "Mutasi Stok" },
      { href: "/pengeluaran", label: "Pengeluaran" },
      { href: "/mesin", label: "Mesin" },
      { href: "/pengaturan", label: "Pengaturan" },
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
