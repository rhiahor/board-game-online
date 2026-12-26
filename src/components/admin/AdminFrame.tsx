"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { FaGamepad } from "react-icons/fa6";
import { LuChartColumn, LuHouse, LuLayoutDashboard, LuList, LuLogOut, LuMenu, LuMessageSquareWarning, LuUsers, LuX } from "react-icons/lu";
import { ThemeToggle } from "@/components/theme";
import { CardLoader, IconButton } from "@/components/ui";
import { ask } from "@/components/ui/Notices";
import { ITO_GAME_ID } from "@/constants/ito";
import { useAdminAuth } from "@/lib/hooks/useAdminAuth";
import { cn } from "@/lib/utils/cn";

const nav = [
  { href: "/admin", label: "ภาพรวม", icon: LuLayoutDashboard, exact: true },
  { href: "/admin/ito/questions", label: "โจทย์ Ito", icon: LuList },
  { href: `/admin/games/${ITO_GAME_ID}/logs`, label: "ประวัติการเล่น", icon: LuChartColumn },
  { href: "/admin/feedback", label: "แจ้งปัญหา", icon: LuMessageSquareWarning },
  { href: "/admin/analytics", label: "ผู้ใช้งาน", icon: LuUsers },
];

const itemClasses = "flex min-h-11 w-full items-center gap-3 rounded-md border-2 px-3 text-small font-semibold transition-colors duration-fast";
const idleClasses = "border-transparent text-fg hover:bg-surface-muted";

const UserContext = createContext<User | null>(null);

/** ผู้ใช้ที่ล็อกอินอยู่ ใช้ได้ในทุกหน้าใต้ (panel) */
export function useAdminUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error("useAdminUser must be used inside <AdminFrame>");
  return user;
}

function Brand() {
  return (
    <Link href="/admin" className="flex min-h-11 items-center gap-3 font-heading text-h3 font-bold">
      <span className="grid h-9 w-9 -rotate-6 place-items-center rounded border-2 border-ink bg-primary text-primary-on">
        <FaGamepad aria-hidden />
      </span>
      หลังบ้าน
    </Link>
  );
}

function Menu({ email, onLogout }: { email: string | null; onLogout: () => void }) {
  const path = usePathname();

  async function logout() {
    if (await ask("คุณต้องเข้าสู่ระบบใหม่เพื่อใช้หน้าแอดมิน", "ออกจากระบบ")) onLogout();
  }

  return (
    <>
      <nav aria-label="เมนูแอดมิน" className="flex-1">
        <ul className="space-y-1">
          {nav.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? path === href : path.startsWith(href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={cn(itemClasses, active ? "border-ink bg-primary text-primary-on" : idleClasses)}>
                  <Icon aria-hidden className="h-5 w-5 shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-1 border-t-2 border-ink pt-3">
        <Link href="/" className={cn(itemClasses, idleClasses)}>
          <LuHouse aria-hidden className="h-5 w-5" />หน้าผู้เล่น
        </Link>
        <button type="button" onClick={logout} className={cn(itemClasses, idleClasses)}>
          <LuLogOut aria-hidden className="h-5 w-5" />ออกจากระบบ
        </button>
        {email && <p title={email} className="truncate px-3 pt-2 text-caption text-fg-muted">{email}</p>}
      </div>
    </>
  );
}

/** โครงหลังบ้าน: ตรวจสิทธิ์ครั้งเดียว และเมนูอยู่กับที่เวลาเปลี่ยนหน้า */
export function AdminFrame({ children }: { children: ReactNode }) {
  const { user, logout } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  if (!user) return <CardLoader label="กำลังตรวจสิทธิ์…" />;

  return (
    <UserContext.Provider value={user}>
      <div className="min-h-screen bg-bg text-fg lg:pl-64">
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 overflow-y-auto border-r-2 border-ink bg-surface p-4 lg:flex">
          <div className="flex items-center justify-between"><Brand /><ThemeToggle /></div>
          <Menu email={user.email} onLogout={logout} />
        </aside>

        <header className="sticky top-0 z-20 border-b-2 border-ink bg-surface pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex h-14 items-center gap-2 px-4">
            <div className="flex-1"><Brand /></div>
            <ThemeToggle />
            <IconButton icon={open ? <LuX /> : <LuMenu />} label={open ? "ปิดเมนู" : "เปิดเมนู"} aria-expanded={open} size="sm" onClick={() => setOpen(!open)} />
          </div>
          {open && (
            <div className="flex max-h-[calc(100dvh-3.5rem)] flex-col gap-3 overflow-y-auto border-t-2 border-ink p-4">
              <Menu email={user.email} onLogout={logout} />
            </div>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 md:px-8 md:pt-8">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
