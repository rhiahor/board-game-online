'use client';

import { useEffect, useState } from 'react';
import { LuMessageSquareWarning, LuSearchX, LuTrash2 } from 'react-icons/lu';
import { AdminPage, Pagination } from '@/components/admin';
import { Alert, Badge, Button, EmptyState, FilterTabs, Heading, Modal, Panel, SearchInput, SkeletonRows, Text, type Tone } from '@/components/ui';
import { ask, notify } from '@/components/ui/Notices';
import { deleteFeedback, updateFeedbackStatus } from '@/lib/firebase/feedback';
import { useFeedback } from '@/lib/hooks/useFeedback';
import { cn } from '@/lib/utils/cn';
import { formatThaiDateTime as formatDate } from '@/lib/utils/date';

type Status = 'pending' | 'reviewed' | 'resolved';
const PAGE_SIZE = 20;
const statuses: { value: Status; label: string; tone: Tone }[] = [
  { value: 'pending', label: 'รอดำเนินการ', tone: 'warning' },
  { value: 'reviewed', label: 'ตรวจสอบแล้ว', tone: 'secondary' },
  { value: 'resolved', label: 'เสร็จสิ้น', tone: 'success' },
];

function StatusBadge({ status = 'pending' }: { status?: Status }) {
  const item = statuses.find(s => s.value === status);
  return <Badge tone={item?.tone} className="shrink-0">{item?.label ?? status}</Badge>;
}

export default function AdminFeedbackPage() {
  const { feedbacks, loading, error } = useFeedback(true);
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>();
  const [updating, setUpdating] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const media = matchMedia('(min-width: 1024px)');
    const sync = () => setWide(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const issues = feedbacks.filter(f => f.type === 'issue');
  const term = search.trim().toLowerCase();
  const filtered = issues.filter(f => (filter === 'all' || f.status === filter)
    && (!term || [f.subject, f.description, f.gameName].some(text => text?.toLowerCase().includes(term))));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selected = issues.find(f => f.id === selectedId);

  async function run(action: () => Promise<unknown>, done: string, failed: string) {
    setUpdating(true);
    try {
      await action();
      notify(done, true);
    } catch {
      notify(failed);
    } finally {
      setUpdating(false);
    }
  }

  async function remove(id: string, subject?: string) {
    if (!await ask(`ลบรายการ “${subject || 'นี้'}” ถาวร กู้คืนไม่ได้`, 'ลบรายการ', true)) return;
    await run(() => deleteFeedback(id), 'ลบรายการแล้ว', 'ลบรายการไม่สำเร็จ ลองอีกครั้ง');
  }

  const detail = selected?.id && <div className="space-y-5">
    <div className="space-y-2">
      <StatusBadge status={selected.status} />
      <Heading level="h3" as="h3" className="break-words">{selected.subject}</Heading>
      <Text variant="small" tone="muted">{selected.gameName}, {formatDate(selected.createdAt)}</Text>
    </div>
    <Text className="whitespace-pre-wrap break-words">{selected.description}</Text>
    <div className="space-y-2 border-t-2 border-ink pt-4">
      <Text variant="small" className="font-semibold">เปลี่ยนสถานะ</Text>
      <FilterTabs label="เปลี่ยนสถานะ" value={selected.status || 'pending'} options={statuses} disabled={updating}
        onChange={status => run(() => updateFeedbackStatus(selected.id!, status), 'อัปเดตสถานะแล้ว', 'อัปเดตสถานะไม่สำเร็จ ลองอีกครั้ง')} />
    </div>
    <Button variant="outline" size="sm" icon={<LuTrash2 aria-hidden />} disabled={updating} onClick={() => remove(selected.id!, selected.subject)}>ลบรายการ</Button>
  </div>;

  return <AdminPage title="แจ้งปัญหา">
    {error && <Alert tone="danger" title="โหลดรายการแจ้งปัญหาไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>}

    <div className="space-y-3">
      <SearchInput label="ค้นหาหัวข้อ รายละเอียด หรือเกม" value={search} onChange={value => { setSearch(value); setPage(1); }} />
      <FilterTabs label="กรองตามสถานะ" value={filter} onChange={value => { setFilter(value); setPage(1); }}
        options={[{ value: 'all', label: 'ทั้งหมด', count: issues.length },
          ...statuses.map(s => ({ ...s, count: issues.filter(f => f.status === s.value).length }))]} />
    </div>

    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-5">
        <Panel padded={false}>
          {loading ? <SkeletonRows />
            : visible.length === 0 ? (issues.length
              ? <EmptyState icon={<LuSearchX />} title="ไม่พบรายการที่ตรงกับการค้นหา" hint="ลองเปลี่ยนคำค้นหรือสถานะ" />
              : <EmptyState icon={<LuMessageSquareWarning />} title="ยังไม่มีการแจ้งปัญหา" />)
            : <ul className="divide-y divide-ink/15">{visible.map(f => <li key={f.id}>
              <button type="button" aria-pressed={f.id === selectedId} onClick={() => setSelectedId(f.id)}
                className={cn('block w-full px-4 py-3 text-left transition-colors duration-fast -outline-offset-2 md:px-5',
                  f.id === selectedId ? 'bg-primary/30 dark:bg-primary/15' : 'hover:bg-surface-muted')}>
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 break-words font-semibold">{f.subject}</span>
                  <StatusBadge status={f.status} />
                </span>
                <span className="mt-1 line-clamp-2 break-words text-small text-fg-muted">{f.description}</span>
                <span className="mt-1 block text-caption text-fg-muted">{f.gameName}, {formatDate(f.createdAt)}</span>
              </button>
            </li>)}</ul>}
        </Panel>
        <Pagination page={current} pages={pages} onChange={setPage} />
      </div>
      <Panel className="sticky top-8 hidden lg:block">
        {detail || <EmptyState title="เลือกรายการเพื่อดูรายละเอียด" />}
      </Panel>
    </div>

    <Modal open={!wide && !!detail} onClose={() => setSelectedId(undefined)} title="รายละเอียด" size="lg">{detail}</Modal>
  </AdminPage>;
}
