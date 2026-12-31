"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { logout } from "@/features/auth/actions";
import type { CurrentUser } from "@/features/auth/current-user";
import { MENU, activeGroup, isActive } from "./menu";
import styles from "./Sidebar.module.css";

export function Sidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const current = pathname === "/" ? undefined : activeGroup(pathname)?.label;
  const [shown, setShown] = useState(current);
  const [open, setOpen] = useState<string[]>(current ? [current] : []);

  // Pindah halaman lewat tautan lain: kelompok halaman itu ikut terbuka.
  if (current !== shown) {
    setShown(current);
    if (current && !open.includes(current)) setOpen([...open, current]);
  }

  function toggle(label: string) {
    if (collapsed) {
      setCollapsed(false);
      setOpen(open.includes(label) ? open : [...open, label]);
    } else {
      setOpen(open.includes(label) ? open.filter((name) => name !== label) : [...open, label]);
    }
  }

  return (
    <aside
      className={`side ${styles.side}`}
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div className={`sb-top ${styles.sideTop}`}>
        <div className={`brand ${styles.brand}`}>
          <div className={styles.logo} aria-hidden="true">S</div>
          <div className={styles.brandText}>
            <div className={styles.brandName}>SAMAQU</div>
            <div className={styles.brandSub}>Produksi</div>
          </div>
        </div>
        <button
          type="button"
          className={`sb-btn ${styles.collapseButton}`}
          aria-label={collapsed ? "Buka menu samping" : "Ciutkan menu samping"}
          title={collapsed ? "Buka menu samping" : "Ciutkan menu samping"}
          aria-pressed={collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          <Icon name="panel" className={styles.collapseIcon} />
        </button>
      </div>

      <nav className="nav" aria-label="Menu utama">
        <Link
          prefetch={false}
          href="/"
          className={pathname === "/" ? "on" : undefined}
          aria-current={pathname === "/" ? "page" : undefined}
          title={collapsed ? "Beranda" : undefined}
        >
          <Icon name="home" />
          <span className={styles.label}>Beranda</span>
        </Link>
        {MENU.map((group, index) => {
          const expanded = !collapsed && open.includes(group.label);
          return (
            <div key={group.label}>
              <button
                type="button"
                className={styles.group}
                data-current={group.label === current && !expanded}
                aria-expanded={expanded}
                aria-controls={`menu-${index}`}
                title={collapsed ? group.label : undefined}
                onClick={() => toggle(group.label)}
              >
                <Icon name={group.icon} />
                <span className={styles.label}>{group.label}</span>
                <Icon name="chevron-right" className={styles.chevron} />
              </button>
              <div id={`menu-${index}`} className={styles.items} hidden={!expanded}>
                {group.items.filter((item) => item.href !== "/").map((item) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      prefetch={false}
                      href={item.href}
                      className={active ? "on" : undefined}
                      aria-current={active ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className={`who ${styles.who}`}>
        <span className="ava">{user.initials}</span>
        <div className={styles.whoText}>
          <div className={styles.whoName}>{user.name}</div>
          <div className="sub" style={{ fontSize: 12 }}>
            {user.roleLabel}
          </div>
        </div>
        <form action={logout} className={styles.logout}>
          <Button type="submit" variant="ghost" size="sm">Keluar</Button>
        </form>
      </div>
    </aside>
  );
}
