'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useAllGames } from '@/lib/hooks/useAllGames';
import { useAdminAuth } from '@/lib/hooks/useAdminAuth';
import AdminShell, { AdminLoading } from './components/AdminShell';

type Summary = { issues: number; openIssues: number; questions: number; inactiveQuestions: number };

async function loadSummary(): Promise<Summary> {
  const feedback = collection(db, 'feedback');
  const questions = collection(db, 'ito_questions');
  const count = async (q: Parameters<typeof getCountFromServer>[0]) => (await getCountFromServer(q)).data().count;
  const [issues, resolved, total, inactive] = await Promise.all([
    count(query(feedback, where('type', '==', 'issue'))),
    count(query(feedback, where('type', '==', 'issue'), where('status', '==', 'resolved'))),
    count(questions),
    count(query(questions, where('isActive', '==', false))),
  ]);
  return { issues, openIssues: issues - resolved, questions: total, inactiveQuestions: inactive };
}

function Stat({ label, value, href, hint }: { label: string; value?: number; href: string; hint?: string }) {
  return <Link href={href} className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition hover:border-slate-400">
    <p className="text-sm text-gray-600">{label}</p>
    <p className="mt-1 text-3xl font-bold">{value === undefined ? '–' : value.toLocaleString()}</p>
    {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
  </Link>;
}

export default function AdminDashboardPage() {
  const { user, loading, logout } = useAdminAuth();
  const { games, loading: gamesLoading } = useAllGames();
  const [summary, setSummary] = useState<Summary>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadSummary().then(setSummary).catch(error => {
      console.error('Error loading summary:', error);
      setFailed(true);
    });
  }, [user]);

  if (loading || gamesLoading) return <AdminLoading />;
  if (!user) return null;

  const todo = [
    summary?.openIssues ? { href: '/admin/feedback', text: `แจ้งปัญหายังไม่เสร็จ ${summary.openIssues} รายการ` } : null,
    summary?.inactiveQuestions ? { href: '/admin/ito/questions?status=inactive', text: `โจทย์ที่ยังปิดอยู่ ${summary.inactiveQuestions} ข้อ` } : null,
  ].filter(Boolean) as { href: string; text: string }[];

  return <AdminShell title="ภาพรวม" user={user} onLogout={logout}>
    {failed && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">โหลดตัวเลขสรุปไม่สำเร็จ ลองรีเฟรชหน้า</p>}

    <section aria-label="สรุป" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="เกมทั้งหมด" value={games.length} href="#games" hint={`เปิดใช้ ${games.filter(g => g.isActive !== false).length} เกม`} />
      <Stat label="โจทย์ Ito" value={summary?.questions} href="/admin/ito/questions" hint={summary && `เปิดใช้ ${summary.questions - summary.inactiveQuestions} ข้อ`} />
      <Stat label="แจ้งปัญหาที่ยังไม่เสร็จ" value={summary?.openIssues} href="/admin/feedback" hint={summary && `ทั้งหมด ${summary.issues} รายการ`} />
      <Stat label="ผู้ใช้งาน" href="/admin/analytics" hint="ดูช่วงอายุและอุปกรณ์" />
    </section>

    <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="font-semibold">งานที่ต้องดู</h2>
      {!summary ? <p className="mt-2 text-sm text-gray-500">กำลังตรวจสอบ…</p>
        : todo.length === 0 ? <p className="mt-2 text-sm text-gray-600">ไม่มีงานค้าง</p>
        : <ul className="mt-2 divide-y divide-gray-100">{todo.map(item =>
          <li key={item.href}><Link href={item.href} className="flex min-h-11 items-center justify-between text-sm hover:text-slate-600">
            {item.text}<span aria-hidden>→</span>
          </Link></li>)}
        </ul>}
    </section>

    <section id="games" className="mt-8">
      <h2 className="mb-3 text-lg font-bold">จัดการเกม</h2>
      {games.length === 0 ? <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-600">ไม่พบข้อมูลเกม</p>
        : <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">{games.map(game =>
          <li key={game.id}>
            <Link href={`/admin/games/${game.id}`} className="flex h-full items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:border-slate-400">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{game.name}</span>
                <span className="text-sm text-gray-600">{game.minPlayer}–{game.maxPlayer} คน</span>
              </span>
              {game.isActive === false
                ? <span className="shrink-0 rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-800">ปิดใช้งาน</span>
                : <span className="shrink-0 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">เปิดใช้งาน</span>}
            </Link>
          </li>)}
        </ul>}
    </section>
  </AdminShell>;
}
