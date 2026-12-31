"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { MENU, activeGroup } from "./menu";
import styles from "./MobileTabBar.module.css";

export function MobileTabBar() {
  const current = activeGroup(usePathname());

  return (
    <nav className={`tabbar ${styles.tabbar}`} aria-label="Menu utama">
      {MENU.map((group) => (
        <Link
          key={group.label}
          prefetch={false}
          href={group.items[0]!.href}
          className={group === current ? "on" : undefined}
          aria-current={group === current ? "true" : undefined}
        >
          <Icon name={group.icon} />
          {group.short}
        </Link>
      ))}
    </nav>
  );
}
