"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { logout } from "@/features/auth/actions";
import type { CurrentUser } from "@/features/auth/current-user";
import { MENU, isActive } from "./menu";
import styles from "./Sidebar.module.css";

export function Sidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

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
        {MENU.map((group) => (
          <div key={group.label} className={styles.groupBlock}>
            <span className={`grp ${styles.groupLabel}`}>{group.label}</span>
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link prefetch={false}
                  key={item.href}
                  href={item.href}
                  className={active ? "on" : undefined}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon name={item.icon} />
                  <span className={`lb ${styles.label}`}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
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
