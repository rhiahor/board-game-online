import { cn } from "@/lib/utils/cn";

const cards = [
  { number: 7, tilt: "-rotate-12 translate-y-1", color: "bg-secondary text-secondary-on" },
  { number: 42, tilt: "", color: "bg-surface text-fg" },
  { number: 88, tilt: "rotate-12 translate-y-1", color: "bg-warning text-on-status" },
];

const sizes = {
  sm: "h-20 w-14 -mx-1 text-h2",
  lg: "h-32 w-[5.5rem] -mx-1.5 text-display md:h-56 md:w-40 md:-mx-3 md:text-number",
};

/** การ์ดเลขของเกม Ito เรียงจากน้อยไปมาก busy = ยกขึ้นทีละใบ ใช้เป็นตัวโหลด */
export function NumberCards({ size = "sm", busy = false, className }: { size?: keyof typeof sizes; busy?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn("flex items-center justify-center", className)}>
      {cards.map(({ number, tilt, color }, i) => (
        <span key={number} className={cn("block", number === 42 && "relative z-10", busy && "animate-deal motion-reduce:animate-pulse")} style={{ animationDelay: `${i * 160}ms` }}>
          <span className={cn("grid place-items-center rounded-md border-2 border-ink font-number font-bold shadow-brutal-sm", sizes[size], tilt, color)}>
            {number}
          </span>
        </span>
      ))}
    </div>
  );
}

/** ตัวโหลดเต็มจอ ใช้ตอนยังไม่รู้ว่าจะแสดงหน้าไหน */
export function CardLoader({ label }: { label: string }) {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg text-fg">
      <NumberCards busy />
      <p className="text-small font-semibold">{label}</p>
    </div>
  );
}
