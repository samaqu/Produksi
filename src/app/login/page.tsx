import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AegeanScene } from "@/components/ui/AegeanScene";
import { LoginForm } from "@/features/auth/components/LoginForm";
import styles from "@/features/auth/components/login.module.css";
import { getCurrentUser } from "@/features/auth/session";
import { greeting } from "@/lib/format";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <main className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.greeting}>
          <p className={styles.hello}>{greeting()}</p>
          <p className={styles.motto}>Semua proses punya arti.</p>
        </div>
        <AegeanScene className={styles.scene} />
      </div>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">S</span>
          <div>
            <div className={styles.brandName}>SAMAQU</div>
            <div className="sub">Produksi</div>
          </div>
        </div>
        <h1 className={styles.title}>Masuk ke dashboard produksi</h1>
        <LoginForm />
        <p className={styles.help}>Lupa password? Minta admin untuk reset.</p>
      </div>
    </main>
  );
}
