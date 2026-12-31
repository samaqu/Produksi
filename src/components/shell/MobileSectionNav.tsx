"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeGroup, isActive } from "./menu";
import styles from "./MobileSectionNav.module.css";

/** Di HP: halaman lain dalam kelompok menu yang sama. */
export function MobileSectionNav() {
  const pathname = usePathname();
  const group = activeGroup(pathname);
  if (!group) return null;

  return (
    <nav className={styles.nav} aria-label={group.label}>
      <div className="scroller">
        {group.items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              prefetch={false}
              // Halaman yang sedang dibuka bisa berada di luar layar.
              ref={active ? (link) => link?.scrollIntoView({ block: "nearest", inline: "center" }) : undefined}
              href={item.href}
              className={`chip ${active ? "on" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
