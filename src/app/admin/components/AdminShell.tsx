'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { LuArrowLeft, LuChartColumn, LuHouse, LuLayoutDashboard, LuList, LuLogOut, LuMenu, LuMessageSquareWarning, LuUsers, LuX } from 'react-icons/lu';
import { ask } from '@/components/ui/Notices';
import { ITO_GAME_ID } from '@/constants/ito';
import { cn } from '@/lib/utils/cn';

const nav = [
  { href: '/admin', label: 'ภาพรวม', icon: LuLayoutDashboard, exact: true },
  { href: '/admin/ito/questions', label: 'โจทย์ Ito', icon: LuList },
  { href: `/admin/games/${ITO_GAME_ID}/logs`, label: 'ประวัติการเล่น', icon: LuChartColumn },
  { href: '/admin/feedback', label: 'แจ้งปัญหา', icon: LuMessageSquareWarning },
  { href: '/admin/analytics', label: 'ผู้ใช้งาน', icon: LuUsers },
];

type Props = {
  title: ReactNode;
  user: User | null;
  onLogout: () => void;
  back?: string;
  actions?: ReactNode;
  children: ReactNode;
};

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return <ul className="space-y-1">
    {nav.map(({ href, label, icon: Icon, exact }) => {
      const active = exact ? path === href : path.startsWith(href);
      return <li key={href}>
        <Link href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
          className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
            active ? 'bg-slate-800 text-white' : 'text-gray-700 hover:bg-gray-100')}>
          <Icon aria-hidden className="h-5 w-5 shrink-0" />{label}
        </Link>
      </li>;
    })}
  </ul>;
}

export function AdminLoading() {
  return <div role="status" className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-700">กำลังโหลด…</div>;
}

export default function AdminShell({ title, user, onLogout, back, actions, children }: Props) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  async function logout() {
    if (await ask('คุณต้องเข้าสู่ระบบใหม่เพื่อใช้หน้าแอดมิน', 'ออกจากระบบ')) onLogout();
  }

  const footer = <div className="space-y-1 border-t border-gray-200 pt-3">
    {user?.email && <p className="truncate px-3 pb-2 text-xs text-gray-500" title={user.email}>{user.email}</p>}
    <Link href="/" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
      <LuHouse aria-hidden className="h-5 w-5" />หน้าผู้เล่น
    </Link>
    <button onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50">
      <LuLogOut aria-hidden className="h-5 w-5" />ออกจากระบบ
    </button>
  </div>;

  return <div className="min-h-screen bg-gray-50 text-gray-900 lg:pl-60">
    <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between border-r border-gray-200 bg-white p-3 lg:flex">
      <nav aria-label="เมนูแอดมิน">
        <p className="px-3 pb-4 pt-2 text-lg font-bold">Admin Panel</p>
        <NavLinks />
      </nav>
      {footer}
    </aside>

    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <button className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-gray-100 lg:hidden"
          aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <LuX className="h-5 w-5" /> : <LuMenu className="h-5 w-5" />}
        </button>
        {back && <Link href={back} aria-label="ย้อนกลับ" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100">
          <LuArrowLeft className="h-5 w-5" />
        </Link>}
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold sm:text-xl">{title}</h1>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {open && <nav aria-label="เมนูแอดมิน" className="space-y-3 border-t border-gray-200 p-3 lg:hidden">
        <NavLinks onNavigate={() => setOpen(false)} />
        {footer}
      </nav>}
    </header>

    <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8">{children}</main>
  </div>;
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  const btn = 'min-h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium hover:bg-gray-50 disabled:opacity-40';
  return <nav aria-label="เลือกหน้า" className="mt-4 flex items-center justify-center gap-3">
    <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)}>ก่อนหน้า</button>
    <span className="text-sm text-gray-600">หน้า {page} / {pages}</span>
    <button className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)}>ถัดไป</button>
  </nav>;
}
