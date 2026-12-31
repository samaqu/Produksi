import { Boat, Cloud, Village } from "@/components/ui/AegeanScene";
import type { DayPeriod } from "@/lib/format";
import styles from "./login.module.css";

const STARS = [
  [6, 12], [14, 34], [23, 8], [31, 26], [38, 13], [46, 38], [53, 7], [60, 24], [67, 12], [74, 33], [82, 9], [90, 22], [96, 40],
];

/** Perahu mendekat ke dermaga: mulai, email terisi, password terisi, lalu sandar saat masuk. */
const BOAT_X = [905, 850, 795, 715];

export function LoginScene({
  mood,
  progress,
  onNextMood,
}: {
  mood: DayPeriod;
  progress: number;
  onNextMood: () => void;
}) {
  return (
    <div className={styles.stage}>
      {(["pagi", "siang", "sore", "malam"] as const).map((name) => (
        <div key={name} className={`${styles.sky} ${styles[name]}`} data-on={mood === name} />
      ))}
      <div className={styles.stars} aria-hidden="true">
        {STARS.map(([left, top]) => (
          <i key={left} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${left! * 60}ms` }} />
        ))}
      </div>
      <button
        type="button"
        className={styles.orb}
        onClick={onNextMood}
        aria-label={`Suasana ${mood}. Ganti suasana`}
        title="Ganti suasana"
      />
      <svg className={styles.clouds} viewBox="0 0 1600 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <g className={styles.cloudSlow}>
          <Cloud x={560} y={170} scale={1.3} fill="var(--cloud)" />
          <Cloud x={1330} y={70} scale={1.1} fill="var(--cloud)" />
        </g>
        <g className={styles.cloudFast}>
          <Cloud x={800} y={250} scale={1.5} fill="var(--cloud-near)" />
        </g>
      </svg>
      <svg className={styles.land} viewBox="0 0 1600 900" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
        <g className={styles.far}>
          <path d="M-60 742 C260 700 760 716 1660 706 V960 H-60Z" style={{ fill: "var(--sea)" }} />
          <path
            className={styles.waves}
            d="M700 760 h70 M980 748 h54 M1180 792 h90 M1420 760 h60 M860 862 h80 M1080 846 h48 M1300 872 h110"
          />
        </g>
        <g className={styles.sail} style={{ transform: `translate(${BOAT_X[progress]}px, 806px)` }}>
          <g transform="scale(1.25)">
            <Boat />
          </g>
        </g>
        <g className={styles.near}>
          <g transform="translate(910 164) scale(-1.15 1.15)">
            <Village />
          </g>
        </g>
      </svg>
    </div>
  );
}
