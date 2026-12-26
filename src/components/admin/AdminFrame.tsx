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

/** รูปและชื่อจากบัญชี Google ไม่มีรูปหรือโหลดไม่ได้ = ตัวอักษรแรก */
function Profile({ user }: { user: User }) {
  const [broken, setBroken] = useState(false);
  // บัญชีที่เคยใช้รหัสผ่านมาก่อนอาจมีรูปและชื่อเฉพาะในข้อมูลของ Google ที่ผูกไว้
  const photo = user.photoURL ?? user.providerData.find(p => p.photoURL)?.photoURL;
  const name = user.displayName ?? user.providerData.find(p => p.displayName)?.displayName;

  return (
    <div className="flex items-center gap-3 px-3 pb-2">
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-ink bg-secondary font-heading font-bold text-secondary-on">
        {photo && !broken
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-cover" />
          : (name || user.email || "?").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        {name && <p title={name} className="truncate text-small font-semibold">{name}</p>}
        {user.email && <p title={user.email} className="truncate text-caption text-fg-muted">{user.email}</p>}
      </div>
    </div>
  );
}

function Menu({ user, onLogout }: { user: User; onLogout: () => void }) {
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
        <Profile user={user} />
        <Link href="/" className={cn(itemClasses, idleClasses)}>
          <LuHouse aria-hidden className="h-5 w-5" />หน้าผู้เล่น
        </Link>
        <button type="button" onClick={logout} className={cn(itemClasses, idleClasses)}>
          <LuLogOut aria-hidden className="h-5 w-5" />ออกจากระบบ
        </button>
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
          <Menu user={user} onLogout={logout} />
        </aside>

        <header className="sticky top-0 z-20 border-b-2 border-ink bg-surface pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex h-14 items-center gap-2 px-4">
            <div className="flex-1"><Brand /></div>
            <ThemeToggle />
            <IconButton icon={open ? <LuX /> : <LuMenu />} label={open ? "ปิดเมนู" : "เปิดเมนู"} aria-expanded={open} size="sm" onClick={() => setOpen(!open)} />
          </div>
          {open && (
            <div className="flex max-h-[calc(100dvh-3.5rem)] flex-col gap-3 overflow-y-auto border-t-2 border-ink p-4">
              <Menu user={user} onLogout={logout} />
            </div>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 md:px-8 md:pt-8">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
