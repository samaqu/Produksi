import styles from "@/features/inventory/components/sheet.module.css";
import { formatQty } from "@/lib/format";
import own from "./plan.module.css";

/** Tab lembar per size di bawah tabel. */
export function SizeTabs({
  items,
  value,
  onChange,
}: {
  items: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={`${styles.sheets} ${own.tabs}`} role="group" aria-label="Pilih lembar">
      {items.map((item) => (
        <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
          {item.label} {item.count === undefined ? null : <span>{formatQty(item.count)}</span>}
        </button>
      ))}
    </div>
  );
}
