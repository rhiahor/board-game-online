import { cn } from "@/lib/utils/cn";

type SwitchProps = { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean };

export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-14 shrink-0 items-center justify-center rounded-md disabled:opacity-50"
    >
      <span className={cn("flex h-7 w-12 items-center rounded-full border-2 border-ink px-0.5 transition-colors duration-fast", checked ? "bg-success" : "bg-surface-muted")}>
        <span className={cn("h-5 w-5 rounded-full transition-transform duration-fast", checked ? "translate-x-5 bg-on-status" : "bg-fg-subtle")} />
      </span>
    </button>
  );
}
