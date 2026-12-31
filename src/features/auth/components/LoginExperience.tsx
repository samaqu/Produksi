"use client";

import { useState } from "react";
import { greeting, type DayPeriod } from "@/lib/format";
import { LoginForm } from "./LoginForm";
import { LoginScene } from "./LoginScene";
import styles from "./login.module.css";

const PERIODS: DayPeriod[] = ["pagi", "siang", "sore", "malam"];

export function LoginExperience({ period }: { period: DayPeriod }) {
  const [mood, setMood] = useState(period);
  const [progress, setProgress] = useState(0);

  // Geseran ditulis langsung ke CSS, supaya gerakan kursor tidak merender ulang form.
  const follow = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const { style } = event.currentTarget;
    style.setProperty("--px", String((event.clientX / window.innerWidth - 0.5) * 2));
    style.setProperty("--py", String((event.clientY / window.innerHeight - 0.5) * 2));
  };

  return (
    <main className={styles.page} data-mood={mood} onPointerMove={follow}>
      <LoginScene
        mood={mood}
        progress={progress}
        onNextMood={() => setMood(PERIODS[(PERIODS.indexOf(mood) + 1) % PERIODS.length]!)}
      />
      <div className={styles.greeting}>
        <p className={styles.hello}>{greeting(mood)}</p>
        <p className={styles.motto}>Semua proses punya arti.</p>
      </div>
      <div className={styles.panel}>
        <LoginForm onProgress={setProgress} />
      </div>
    </main>
  );
}
