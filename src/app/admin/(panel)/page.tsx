'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { LuChevronRight, LuCircleCheck, LuGamepad2 } from 'react-icons/lu';
import { AdminPage, Stat, StatGrid } from '@/components/admin';
import { Alert, Badge, EmptyState, Panel, SkeletonRows, Text } from '@/components/ui';
import { db } from '@/lib/firebase/config';
import { useAllGames } from '@/lib/hooks/useAllGames';

type Summary = { issues: number; openIssues: number; questions: number; inactiveQuestions: number; users: number };

const rowClasses = 'flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-muted md:px-5';

async function loadSummary(): Promise<Summary> {
  const feedback = collection(db, 'feedback');
  const questions = collection(db, 'ito_questions');
  const count = async (q: Parameters<typeof getCountFromServer>[0]) => (await getCountFromServer(q)).data().count;
  const [issues, resolved, total, inactive, users] = await Promise.all([
    count(query(feedback, where('type', '==', 'issue'))),
    count(query(feedback, where('type', '==', 'issue'), where('status', '==', 'resolved'))),
    count(questions),
    count(query(questions, where('isActive', '==', false))),
    count(collection(db, 'user_analytics')),
  ]);
  return { issues, openIssues: issues - resolved, questions: total, inactiveQuestions: inactive, users };
}

export default function AdminDashboardPage() {
  const { games, loading: gamesLoading } = useAllGames();
  const [summary, setSummary] = useState<Summary>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadSummary().then(setSummary).catch(error => {
      console.error('Error loading summary:', error);
      setFailed(true);
    });
  }, []);

  const todo = [
    summary?.openIssues ? { href: '/admin/feedback', text: `แจ้งปัญหายังไม่เสร็จ ${summary.openIssues} รายการ` } : null,
    summary?.inactiveQuestions ? { href: '/admin/ito/questions?status=inactive', text: `โจทย์ที่ยังปิดอยู่ ${summary.inactiveQuestions} ข้อ` } : null,
  ].filter(item => item !== null);
  const fallback = failed ? '–' : undefined;

  return <AdminPage title="ภาพรวม">
    {failed && <Alert tone="danger" title="โหลดตัวเลขสรุปไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>}

    <StatGrid label="สรุป">
      <Stat label="โจทย์ Ito" value={summary?.questions ?? fallback} href="/admin/ito/questions" hint={summary && `เปิดใช้ ${summary.questions - summary.inactiveQuestions} ข้อ`} />
      <Stat label="แจ้งปัญหาที่ยังไม่เสร็จ" value={summary?.openIssues ?? fallback} href="/admin/feedback" hint={summary && `ทั้งหมด ${summary.issues} รายการ`} />
      <Stat label="ผู้ใช้งาน" value={summary?.users ?? fallback} href="/admin/analytics" hint="ดูช่วงอายุและอุปกรณ์" />
      <Stat label="เกมทั้งหมด" value={gamesLoading ? undefined : games.length} hint={!gamesLoading && `เปิดใช้ ${games.filter(g => g.isActive !== false).length} เกม`} />
    </StatGrid>

    <div className="grid gap-5 md:gap-6 lg:grid-cols-2">
      <Panel title="งานที่ต้องดู" padded={false}>
        {!summary ? (failed ? <EmptyState title="ตรวจสอบไม่ได้" /> : <SkeletonRows rows={2} />)
          : todo.length === 0 ? <EmptyState icon={<LuCircleCheck />} title="ไม่มีงานค้าง" />
          : <ul className="divide-y divide-ink/15">{todo.map(item =>
            <li key={item.href}><Link href={item.href} className={rowClasses}>
              {item.text}<LuChevronRight aria-hidden className="shrink-0" />
            </Link></li>)}
          </ul>}
      </Panel>

      <Panel title="จัดการเกม" padded={false}>
        {gamesLoading ? <SkeletonRows rows={2} label="กำลังโหลดเกม" />
          : games.length === 0 ? <EmptyState icon={<LuGamepad2 />} title="ไม่พบข้อมูลเกม" />
          : <ul className="divide-y divide-ink/15">{games.map(game =>
            <li key={game.id}><Link href={`/admin/games/${game.id}`} className={rowClasses}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{game.name}</span>
                <Text as="span" variant="small" tone="muted">{game.minPlayer}–{game.maxPlayer} คน</Text>
              </span>
              <Badge tone={game.isActive === false ? 'neutral' : 'success'}>{game.isActive === false ? 'ปิดอยู่' : 'เปิดใช้'}</Badge>
              <LuChevronRight aria-hidden className="shrink-0" />
            </Link></li>)}
          </ul>}
      </Panel>
    </div>
  </AdminPage>;
}
