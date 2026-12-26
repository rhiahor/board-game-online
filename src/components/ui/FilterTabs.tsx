import { cn } from "@/lib/utils/cn";

type FilterTabsProps<T extends string> = {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  disabled?: boolean;
  className?: string;
};

/** เลือกได้หนึ่งค่าจากตัวเลือกไม่กี่ตัว ใช้กรองรายการหรือเปลี่ยนสถานะ */
export function FilterTabs<T extends string>({ label, value, onChange, options, disabled, className }: FilterTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => !active && onChange(option.value)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-ink px-3 text-small font-semibold transition-colors duration-fast disabled:opacity-50",
              active ? "bg-primary text-primary-on" : "bg-surface text-fg hover:bg-surface-muted",
            )}
          >
            {option.label}
            {option.count !== undefined && <span className="font-number tabular-nums">{option.count.toLocaleString()}</span>}
          </button>
        );
      })}
    </div>
  );
}
