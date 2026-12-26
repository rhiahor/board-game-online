'use client';

import { ask, notify } from "@/components/ui/Notices";
import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { LuList, LuPencil, LuPlus, LuSearchX, LuTrash2 } from 'react-icons/lu';
import { db } from '@/lib/firebase/config';
import { ItoQuestion } from '@/types/ito';
import { AdminPage, BulkBar, Pagination } from '@/components/admin';
import { Alert, Button, Checkbox, EmptyState, FilterTabs, IconButton, Input, Modal, Panel, SearchInput, SkeletonRows, Switch, Text, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils/cn';

type Status = 'all' | 'active' | 'inactive';
const PAGE_SIZE = 25;
const normalize = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

function listForConfirm(items: ItoQuestion[]) {
  const shown = items.slice(0, 5).map(q => '• ' + q.questionsTH).join('\n');
  return items.length > 5 ? `${shown}\nและอีก ${items.length - 5} ข้อ` : shown;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<ItoQuestion[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<ItoQuestion | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [createdBy, setCreatedBy] = useState('Admin');
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);

  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void loadQuestions();
    const requested = new URLSearchParams(location.search).get('status');
    if (requested === 'active' || requested === 'inactive') setStatus(requested);
  }, []);

  async function loadQuestions() {
    try {
      const snapshot = await getDocs(collection(db, 'ito_questions'));
      const rows = snapshot.docs.map(d => {
        const data = d.data();
        return { id: d.id, questionsTH: data.questionsTH || '', isActive: data.isActive ?? true, createdBy: data.createdBy };
      });
      // ปิดอยู่ก่อน แล้วเรียงตามชื่อ
      rows.sort((a, b) => a.isActive !== b.isActive ? (a.isActive ? 1 : -1) : a.questionsTH.localeCompare(b.questionsTH, 'th'));
      setQuestions(rows);
    } catch (error) {
      console.error('Error loading questions:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const term = normalize(search);
    return questions.filter(q =>
      (status === 'all' || (status === 'active') === q.isActive) &&
      (!term || normalize(q.questionsTH).includes(term) || normalize(q.createdBy || '').includes(term)));
  }, [questions, search, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const chosen = questions.filter(q => selected.has(q.id));
  const allVisibleChosen = visible.length > 0 && visible.every(q => selected.has(q.id));
  const activeCount = questions.filter(q => q.isActive).length;

  function changeFilter(update: () => void) {
    update();
    setPage(1);
    setSelected(new Set());
  }

  function toggleOne(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }

  function toggleVisible() {
    const next = new Set(selected);
    visible.forEach(q => allVisibleChosen ? next.delete(q.id) : next.add(q.id));
    setSelected(next);
  }

  // Firestore รับได้ไม่เกิน 500 รายการต่อ batch
  async function inBatches(items: ItoQuestion[], apply: (batch: ReturnType<typeof writeBatch>, q: ItoQuestion) => void) {
    for (let i = 0; i < items.length; i += 450) {
      const batch = writeBatch(db);
      items.slice(i, i + 450).forEach(q => apply(batch, q));
      await batch.commit();
    }
  }

  async function setActive(items: ItoQuestion[], isActive: boolean) {
    const targets = items.filter(q => q.isActive !== isActive);
    if (!targets.length) return notify(isActive ? 'โจทย์ที่เลือกเปิดอยู่แล้ว' : 'โจทย์ที่เลือกปิดอยู่แล้ว', true);
    setBusy(true);
    try {
      await inBatches(targets, (batch, q) => batch.update(doc(db, 'ito_questions', q.id), { isActive, updatedAt: serverTimestamp() }));
      const ids = new Set(targets.map(q => q.id));
      setQuestions(rows => rows.map(q => ids.has(q.id) ? { ...q, isActive } : q));
      setSelected(new Set());
      notify(`${isActive ? 'เปิด' : 'ปิด'}ใช้งาน ${targets.length} ข้อแล้ว`, true);
    } catch (error) {
      console.error('Error updating questions:', error);
      notify('เปลี่ยนสถานะไม่สำเร็จ ลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  }

  async function remove(items: ItoQuestion[]) {
    if (!items.length) return;
    const message = `ลบโจทย์ ${items.length} ข้อถาวร กู้คืนไม่ได้\n\n${listForConfirm(items)}`;
    if (!await ask(message, `ลบ ${items.length} ข้อ`, true)) return;
    setBusy(true);
    try {
      await inBatches(items, (batch, q) => batch.delete(doc(db, 'ito_questions', q.id)));
      const ids = new Set(items.map(q => q.id));
      setQuestions(rows => rows.filter(q => !ids.has(q.id)));
      setSelected(new Set());
      notify(`ลบโจทย์ ${items.length} ข้อแล้ว`, true);
    } catch (error) {
      console.error('Error deleting questions:', error);
      notify('ลบโจทย์ไม่สำเร็จ ลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  }

  function openEditor(question: ItoQuestion | null) {
    setEditingQuestion(question);
    setQuestionText(question?.questionsTH || '');
    setCreatedBy(question?.createdBy || 'Admin');
    setShowModal(true);
  }

  async function handleSave() {
    if (!questionText.trim()) return notify('กรุณากรอกโจทย์');
    const text = normalize(questionText);
    const duplicate = questions.find(q => q.id !== editingQuestion?.id && normalize(q.questionsTH) === text);
    if (duplicate) return notify(`โจทย์นี้มีอยู่แล้ว: "${duplicate.questionsTH}"`);

    setSubmitting(true);
    try {
      const fields = { questionsTH: questionText.trim(), createdBy: createdBy.trim() || 'Admin', updatedAt: serverTimestamp() };
      if (editingQuestion) {
        await updateDoc(doc(db, 'ito_questions', editingQuestion.id), fields);
        setQuestions(rows => rows.map(q => q.id === editingQuestion.id ? { ...q, questionsTH: fields.questionsTH, createdBy: fields.createdBy } : q));
        notify('บันทึกโจทย์แล้ว', true);
      } else {
        // โจทย์ใหม่ปิดไว้ก่อน รอตรวจแล้วค่อยเปิด
        const ref = await addDoc(collection(db, 'ito_questions'), { ...fields, isActive: false, createdAt: serverTimestamp() });
        setQuestions(rows => [{ id: ref.id, questionsTH: fields.questionsTH, createdBy: fields.createdBy, isActive: false }, ...rows]);
        notify('เพิ่มโจทย์แล้ว เปิดใช้งานเมื่อพร้อม', true);
      }
      setShowModal(false);
    } catch (error) {
      console.error('Error saving question:', error);
      notify('บันทึกโจทย์ไม่สำเร็จ ลองอีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  return <AdminPage title="โจทย์ Ito" actions={<Button icon={<LuPlus aria-hidden />} onClick={() => openEditor(null)}>เพิ่มโจทย์</Button>}>
    {failed && <Alert tone="danger" title="โหลดโจทย์ไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>}

    <div className="space-y-3">
      <SearchInput label="ค้นหาโจทย์หรือผู้สร้าง" value={search} onChange={value => changeFilter(() => setSearch(value))} />
      <FilterTabs label="กรองตามสถานะ" value={status} onChange={value => changeFilter(() => setStatus(value))} options={[
        { value: 'all', label: 'ทั้งหมด', count: questions.length },
        { value: 'active', label: 'เปิดใช้', count: activeCount },
        { value: 'inactive', label: 'ปิดอยู่', count: questions.length - activeCount },
      ]} />
    </div>

    {chosen.length > 0 && <BulkBar text={`เลือก ${chosen.length} ข้อ`}>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => setActive(chosen, true)}>เปิดใช้</Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => setActive(chosen, false)}>ปิดใช้</Button>
      <Button size="sm" variant="danger" disabled={busy} onClick={() => remove(chosen)}>ลบ</Button>
      <Button size="sm" variant="ghost" className="text-primary-on hover:bg-primary-on/10" disabled={busy} onClick={() => setSelected(new Set())}>ยกเลิก</Button>
    </BulkBar>}

    <Panel padded={false}>
      <div className="flex min-h-12 items-center gap-4 border-b-2 border-ink bg-surface-muted px-4 text-small font-semibold md:px-5">
        <Checkbox label="เลือกทั้งหมดในหน้านี้" checked={allVisibleChosen} onChange={toggleVisible} disabled={!visible.length} />
        <span>พบ {filtered.length} ข้อ</span>
      </div>
      {loading ? <SkeletonRows label="กำลังโหลดโจทย์" />
        : visible.length === 0 ? (questions.length
          ? <EmptyState icon={<LuSearchX />} title="ไม่พบโจทย์ที่ตรงกับการค้นหา" hint="ลองเปลี่ยนคำค้นหรือสถานะ" />
          : <EmptyState icon={<LuList />} title="ยังไม่มีโจทย์" action={!failed && <Button onClick={() => openEditor(null)}>เพิ่มโจทย์แรก</Button>} />)
        : <ul className="divide-y divide-ink/15">{visible.map(q =>
          <li key={q.id} className={cn('flex items-start gap-4 px-4 py-2.5 sm:items-center md:px-5', selected.has(q.id) && 'bg-primary/30 dark:bg-primary/15')}>
            <Checkbox label={`เลือก ${q.questionsTH}`} checked={selected.has(q.id)} onChange={() => toggleOne(q.id)} className="-mt-2.5 sm:-mt-3" />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 sm:flex-nowrap">
              <Text className="w-full break-words sm:w-auto sm:flex-1">{q.questionsTH}</Text>
              <Text as="span" variant="small" tone="muted" className="min-w-16 flex-1 truncate sm:max-w-40">{q.createdBy}</Text>
              <div className="flex shrink-0 items-center gap-1">
                <Switch label={`เปิดใช้ ${q.questionsTH}`} checked={!!q.isActive} disabled={busy} onChange={on => setActive([q], on)} />
                <IconButton variant="ghost" icon={<LuPencil />} label={`แก้ไข ${q.questionsTH}`} onClick={() => openEditor(q)} />
                <IconButton variant="ghost" icon={<LuTrash2 />} label={`ลบ ${q.questionsTH}`} disabled={busy} onClick={() => remove([q])} />
              </div>
            </div>
          </li>)}
        </ul>}
    </Panel>
    <Pagination page={current} pages={pages} onChange={p => { setPage(p); window.scrollTo({ top: 0 }); }} />

    <Modal open={showModal} onClose={() => !submitting && setShowModal(false)} title={editingQuestion ? 'แก้ไขโจทย์' : 'เพิ่มโจทย์ใหม่'}
      footer={<>
        <Button variant="outline" onClick={() => setShowModal(false)} disabled={submitting}>ยกเลิก</Button>
        <Button onClick={handleSave} loading={submitting}>บันทึก</Button>
      </>}>
      <div className="space-y-4">
        <Textarea label="โจทย์ (ภาษาไทย)" value={questionText} onChange={e => setQuestionText(e.target.value)} placeholder="เช่น ความสูง (เซนติเมตร)" rows={3}
          hint={editingQuestion ? undefined : 'โจทย์ใหม่จะปิดไว้ก่อน เปิดใช้งานเมื่อตรวจแล้ว'} />
        <Input label="ผู้สร้าง" value={createdBy} onChange={e => setCreatedBy(e.target.value)} placeholder="Admin" />
      </div>
    </Modal>
  </AdminPage>;
}
