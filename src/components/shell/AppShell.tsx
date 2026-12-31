import { Sidebar } from "./Sidebar";
import { MobileTabBar } from "./MobileTabBar";
import { requireUser } from "@/features/auth/session";
import styles from "./AppShell.module.css";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <>
      <div className="app">
        <Sidebar user={user} />
        <main className={`main ${styles.main}`}>
          <div className={styles.page}>{children}</div>
        </main>
      </div>
      <MobileTabBar />
    </>
  );
}
