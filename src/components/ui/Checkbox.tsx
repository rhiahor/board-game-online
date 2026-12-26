import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils/cn";

type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type"> & { label: string };

/** ช่องติ๊กในรายการ พื้นที่กด 44px โดยไม่ดันระยะห่าง (label ให้โปรแกรมอ่านจอ) */
export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cn("-m-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center", className)}>
      <input type="checkbox" aria-label={label} className="h-5 w-5 cursor-pointer accent-secondary" {...rest} />
    </label>
  );
}
