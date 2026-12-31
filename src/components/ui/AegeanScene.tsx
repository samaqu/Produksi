import styles from "./AegeanScene.module.css";

const C = {
  blue: "#1664B0",
  light: "#4F8FCA",
  window: "var(--scene-window, #4F8FCA)",
  wall: "var(--scene-wall, #FFFFFF)",
  wallShade: "var(--scene-wall-shade, #EFE8DE)",
  land: "var(--scene-land, #D9CDBB)",
  shade: "#3A7FC2",
  sea: "#11508D",
  tree: "#0E4173",
  red: "#D21624",
  cream: "#EFE8DE",
};

function House({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} style={{ fill: C.wall }} />
      <rect x={x + w - 14} y={y} width={14} height={h} style={{ fill: C.wallShade }} />
    </>
  );
}

function Arch({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) {
  const r = w / 2;
  return <path d={`M${x} ${y + h} V${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h}Z`} style={{ fill }} />;
}

function Dome({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <path d={`M${x} ${y - r - 16} V${y - r + 4}`} stroke={C.light} strokeWidth={4} />
      <path d={`M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y}Z`} fill={C.light} />
      <path d={`M${x + r * 0.35} ${y} Q${x + r * 0.4} ${y - r * 0.6} ${x} ${y - r} A${r} ${r} 0 0 1 ${x + r} ${y}Z`} fill={C.shade} />
    </>
  );
}

export function Cloud({ x, y, scale = 1, fill }: { x: number; y: number; scale?: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={fill}>
      <rect x={0} y={24} width={110} height={24} rx={12} />
      <circle cx={38} cy={24} r={16} />
      <circle cx={68} cy={19} r={21} />
    </g>
  );
}

function Flowers({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={C.red}>
      <circle r={12} />
      <circle cx={16} cy={-9} r={11} />
      <circle cx={30} cy={2} r={10} />
      <circle cx={-14} cy={9} r={8} />
    </g>
  );
}

function Robe({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7 0 L-22 7 L-26 42 L-16 43 L-13 25 L-17 82 H17 L13 25 L16 43 L26 42 L22 7 L7 0 Q0 7 -7 0Z" fill={fill} />
      <path d="M0 5 V30" stroke={C.tree} strokeOpacity={0.35} strokeWidth={2} />
    </g>
  );
}

export function Boat() {
  return (
        <g className={styles.boat}>
          <path d="M-7 -104 V-14 H-46Z" fill={C.cream} />
          <path d="M9 -98 V-14 H52Z" fill={C.red} />
          <path d="M0 -112 V0" stroke={C.cream} strokeWidth={6} />
          <path d="M-48 -4 H48 L32 22 H-32Z" fill="#FFFFFF" />
        </g>
  );
}

export function Village() {
  return (
    <>
      <path d="M262 640 C300 560 372 520 450 508 C520 496 560 420 640 392 C700 372 750 366 800 364 V640Z" style={{ fill: C.land }} />
      <path d="M478 506 C458 470 468 432 482 408 C496 432 506 470 486 506Z M508 500 C492 474 498 448 510 430 C522 448 528 474 514 500Z" fill={C.tree} />

      <House x={742} y={226} w={72} h={200} />
      <Arch x={756} y={258} w={18} h={34} fill={C.window} />
      <Dome x={618} y={268} r={36} />
      <House x={580} y={266} w={78} h={140} />
      <Arch x={604} y={298} w={22} h={40} fill={C.blue} />
      <Dome x={712} y={312} r={42} />
      <House x={666} y={310} w={94} h={130} />
      <Arch x={696} y={346} w={26} h={48} fill={C.blue} />

      <House x={526} y={384} w={92} h={120} />
      <Arch x={544} y={416} w={24} h={52} fill={C.red} />
      <rect x={580} y={414} width={20} height={20} style={{ fill: C.blue }} />
      <House x={624} y={404} w={82} h={110} />
      <Arch x={638} y={426} w={18} h={32} fill={C.window} />
      <Arch x={666} y={426} w={18} h={32} fill={C.window} />
      <House x={712} y={420} w={100} h={110} />
      <Arch x={750} y={446} w={28} h={54} fill={C.red} />

      <House x={452} y={498} w={74} h={142} />
      <Arch x={468} y={552} w={24} h={88} fill={C.blue} />
      <rect x={500} y={540} width={14} height={18} style={{ fill: C.window }} />
      <House x={532} y={504} w={96} h={136} />
      <Arch x={550} y={530} w={20} h={34} fill={C.window} />
      <Arch x={582} y={530} w={20} h={34} fill={C.window} />
      <House x={634} y={510} w={90} h={130} />
      <Arch x={658} y={556} w={32} h={84} fill={C.blue} />
      <rect x={644} y={526} width={16} height={16} style={{ fill: C.window }} />
      <House x={730} y={520} w={84} h={120} />
      <Arch x={748} y={544} w={22} h={38} fill={C.window} />

      <Flowers x={610} y={398} />
      <Flowers x={530} y={500} />
      <Flowers x={718} y={512} />
      <Flowers x={770} y={414} />

      <path d="M292 512 V622" stroke={C.tree} strokeWidth={6} strokeLinecap="round" />
      <path d="M292 516 Q372 530 452 514" fill="none" stroke={C.cream} strokeWidth={3} />
      <g className={styles.robes}>
      <Robe x={328} y={520} fill={C.cream} />
      <Robe x={374} y={522} fill={C.red} />
      <Robe x={420} y={519} fill="#FFFFFF" />
      </g>
    </>
  );
}

export function AegeanScene({ className, viewBox = "0 0 800 640" }: { className?: string; viewBox?: string }) {
  return (
    <svg className={className} viewBox={viewBox} overflow="visible" aria-hidden="true">
      <Cloud x={300} y={150} fill={C.light} />
      <Cloud x={668} y={36} scale={0.85} fill={C.light} />
      <circle cx={512} cy={190} r={76} fill={C.red} />
      <Cloud x={536} y={196} fill={C.cream} />
      <path
        d="M560 86 q9 -10 17 0 q9 -10 17 0 M604 56 q8 -9 15 0 q8 -9 15 0"
        fill="none"
        stroke={C.cream}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path d="M-420 640 C-200 540 180 482 460 482 H800 V640Z" fill={C.sea} />
      <path
        d="M36 600 H92 M176 616 H214 M250 540 H296 M60 556 H84"
        stroke={C.light}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <g transform="translate(150 566)">
        <Boat />
      </g>

      <Village />
    </svg>
  );
}
