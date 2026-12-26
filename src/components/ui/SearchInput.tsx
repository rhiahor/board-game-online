import { LuSearch } from "react-icons/lu";
import { cn } from "@/lib/utils/cn";
import { fieldClasses } from "./Field";

type SearchInputProps = { value: string; onChange: (value: string) => void; label: string; placeholder?: string; className?: string };

export function SearchInput({ value, onChange, label, placeholder = label, className }: SearchInputProps) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <LuSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-fg-subtle" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(fieldClasses(false), "h-11 pl-11")} />
    </label>
  );
}
