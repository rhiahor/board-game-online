'use client';

import { ask, notify } from "@/components/ui/Notices";
import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { LuPencil, LuPlus, LuSearch, LuTrash2 } from 'react-icons/lu';
import { db } from '@/lib/firebase/config';
import { ItoQuestion } from '@/types/ito';
import { useAdminAuth } from '@/lib/hooks/useAdminAuth';
import { Modal } from '@/components/ui';
import AdminShell, { AdminLoading, Pagination } from '../../components/AdminShell';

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

  const { user, loading, logout } = useAdminAuth(() => loadQuestions());

  useEffect(() => {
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
      notify('โหลดโจทย์ไม่สำเร็จ ลองรีเฟรชหน้า');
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
    if (!await ask(message, `ลบ ${items.length} ข้อ`)) return;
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

  if (loading) return <AdminLoading />;
  if (!user) return null;

  const chip = (value: Status, label: string, count: number) =>
    <button key={value} aria-pressed={status === value} onClick={() => changeFilter(() => setStatus(value))}
      className={`min-h-11 rounded-lg border px-3 text-sm font-medium ${status === value ? 'border-slate-800 bg-slate-800 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
      {label} ({count})
    </button>;

  return <AdminShell title="โจทย์ Ito" user={user} onLogout={logout}
    actions={<button onClick={() => openEditor(null)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700">
      <LuPlus aria-hidden className="h-4 w-4" /><span className="hidden sm:inline">เพิ่มโจทย์</span><span className="sm:hidden">เพิ่ม</span>
    </button>}>

    <div className="mb-4 space-y-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
      <label className="relative block">
        <span className="sr-only">ค้นหาโจทย์</span>
        <LuSearch aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="search" value={search} onChange={e => changeFilter(() => setSearch(e.target.value))} placeholder="ค้นหาโจทย์หรือผู้สร้าง"
          className="min-h-11 w-full rounded-lg border border-gray-300 pl-9 pr-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-600" />
      </label>
      <div className="flex flex-wrap gap-2">
        {chip('all', 'ทั้งหมด', questions.length)}
        {chip('active', 'เปิดใช้', activeCount)}
        {chip('inactive', 'ปิดอยู่', questions.length - activeCount)}
      </div>
    </div>

    {chosen.length > 0 && <div role="region" aria-label="จัดการรายการที่เลือก"
      className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-10 mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm shadow-sm">
      <span className="mr-auto font-semibold">เลือก {chosen.length} ข้อ</span>
      <button disabled={busy} onClick={() => setActive(chosen, true)} className="min-h-11 rounded-lg bg-emerald-600 px-3 font-medium text-white disabled:opacity-50">เปิดใช้</button>
      <button disabled={busy} onClick={() => setActive(chosen, false)} className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 font-medium disabled:opacity-50">ปิดใช้</button>
      <button disabled={busy} onClick={() => remove(chosen)} className="min-h-11 rounded-lg bg-red-600 px-3 font-medium text-white disabled:opacity-50">ลบ</button>
      <button disabled={busy} onClick={() => setSelected(new Set())} className="min-h-11 rounded-lg px-3 font-medium text-gray-600 hover:bg-gray-100">ยกเลิก</button>
    </div>}

    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex min-h-11 items-center gap-3 border-b border-gray-200 bg-gray-50 px-3 text-sm text-gray-700 sm:px-4">
        <input type="checkbox" className="h-5 w-5" aria-label="เลือกทั้งหมดในหน้านี้" checked={allVisibleChosen} onChange={toggleVisible} disabled={!visible.length} />
        <span>พบ {filtered.length} ข้อ</span>
      </div>
      {visible.length === 0 ? <div className="p-10 text-center text-gray-600">
        {questions.length ? 'ไม่พบโจทย์ที่ตรงกับการค้นหา' : 'ยังไม่มีโจทย์ กด “เพิ่มโจทย์” เพื่อเริ่มต้น'}
      </div> : <ul className="divide-y divide-gray-100">{visible.map(q =>
        <li key={q.id} className={`flex items-start gap-3 px-3 py-3 sm:px-4 ${selected.has(q.id) ? 'bg-slate-50' : ''}`}>
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" aria-label={`เลือก ${q.questionsTH}`} checked={selected.has(q.id)} onChange={() => toggleOne(q.id)} />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm text-gray-900">{q.questionsTH}</p>
            <p className="mt-1 text-xs text-gray-500">
              <span className={q.isActive ? 'text-emerald-700' : 'text-gray-500'}>{q.isActive ? '● เปิดใช้' : '○ ปิดอยู่'}</span>
              {q.createdBy && <> · สร้างโดย {q.createdBy}</>}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button role="switch" aria-checked={q.isActive} aria-label={`เปิดใช้ ${q.questionsTH}`} disabled={busy} onClick={() => setActive([q], !q.isActive)}
              className="flex h-11 w-14 items-center justify-center disabled:opacity-50">
              <span className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${q.isActive ? 'bg-emerald-600' : 'bg-gray-300'}`}>
                <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${q.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
              </span>
            </button>
            <button aria-label={`แก้ไข ${q.questionsTH}`} onClick={() => openEditor(q)} className="flex h-11 w-11 items-center justify-center rounded-lg text-blue-700 hover:bg-blue-50">
              <LuPencil className="h-4 w-4" />
            </button>
            <button aria-label={`ลบ ${q.questionsTH}`} disabled={busy} onClick={() => remove([q])} className="flex h-11 w-11 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-50">
              <LuTrash2 className="h-4 w-4" />
            </button>
          </div>
        </li>)}
      </ul>}
    </div>
    <Pagination page={current} pages={pages} onChange={p => { setPage(p); window.scrollTo({ top: 0 }); }} />

    <Modal open={showModal} onClose={() => !submitting && setShowModal(false)} title={editingQuestion ? 'แก้ไขโจทย์' : 'เพิ่มโจทย์ใหม่'}
      footer={<>
        <button onClick={() => setShowModal(false)} disabled={submitting} className="min-h-11 rounded-lg border border-gray-300 px-4 font-medium hover:bg-gray-50 disabled:opacity-50">ยกเลิก</button>
        <button onClick={handleSave} disabled={submitting} className="min-h-11 rounded-lg bg-slate-800 px-4 font-semibold text-white hover:bg-slate-900 disabled:opacity-50">
          {submitting ? 'กำลังบันทึก…' : 'บันทึก'}
        </button>
      </>}>
      <label className="mb-4 block">
        <span className="mb-2 block text-sm font-medium">โจทย์ (ภาษาไทย)</span>
        <textarea value={questionText} onChange={e => setQuestionText(e.target.value)} placeholder="เช่น ความสูง (เซนติเมตร)" rows={3}
          className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-slate-600" />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium">ผู้สร้าง</span>
        <input value={createdBy} onChange={e => setCreatedBy(e.target.value)} placeholder="Admin"
          className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-600" />
      </label>
      {!editingQuestion && <p className="mt-3 text-xs text-gray-500">โจทย์ใหม่จะปิดไว้ก่อน เปิดใช้งานเมื่อตรวจแล้ว</p>}
    </Modal>
  </AdminShell>;
}
