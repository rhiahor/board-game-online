"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getDoc } from "firebase/firestore";
import { LuRefreshCw, LuSearchX, LuTrash2 } from "react-icons/lu";
import { AdminPage, Stat, StatGrid } from "@/components/admin";
import { Alert, Button, EmptyState, Panel, SkeletonRows } from "@/components/ui";
import { gameRef } from "@/lib/firebase/refs";
import { useItoQuestions } from "@/lib/hooks/useItoGameLogs";
import { useLogFilters } from "./hooks/useLogFilters";
import { useLogActions } from "./hooks/useLogActions";
import { LogFilters } from "./components/LogFilters";
import { LogTable } from "./components/LogTable";
import { LogCards } from "./components/LogCards";
import { EditAnswerModal } from "./components/EditAnswerModal";

const PAGE_SIZE = 20;

export default function ItoGameLogsPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const [gameName, setGameName] = useState("เกม");
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);

  useEffect(() => {
    getDoc(gameRef(gameId))
      .then(snap => snap.exists() && setGameName(snap.data().name || "เกม"))
      .catch(error => console.error("Error fetching game:", error));
  }, [gameId]);

  const filters = useLogFilters(true, displayCount);
  const visible = filters.filteredLogs.slice(0, displayCount);
  const { questions, loadOptions, failed } = useItoQuestions(visible);
  const actions = useLogActions(filters.refresh);
  const { counts, loading } = filters;
  const stat = (value: number) => filters.counted ? value : filters.error ? "–" : undefined;

  return (
    <AdminPage title="ประวัติการเล่น" description={gameName} back={{ href: `/admin/games/${gameId}`, label: "ตั้งค่าเกม" }}
      actions={counts.test > 0 && (
        <Button size="sm" variant="outline" icon={<LuTrash2 aria-hidden />} disabled={actions.busy} onClick={() => actions.deleteTests(counts.test)}>
          ลบคำตอบทดสอบ
        </Button>
      )}>
      {filters.error && <Alert tone="danger" title="โหลดประวัติไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>}
      {failed && <Alert tone="warning">โหลดชื่อโจทย์ไม่สำเร็จ ตารางจะแสดงรหัสโจทย์แทน</Alert>}

      <StatGrid label="สรุป">
        <Stat label="ทั้งหมด" value={stat(counts.total)} hint="คำตอบ" />
        <Stat label="ตรงกับตัวกรอง" value={stat(filters.filteredCount)} hint="คำตอบ" />
        <Stat label="คำตอบทดสอบ" value={stat(counts.test)} hint="คำตอบ" />
        <Stat label="แก้ไขแล้ว" value={stat(counts.edited)} hint="คำตอบ" />
      </StatGrid>

      <LogFilters filters={filters} questions={questions} loadOptions={loadOptions} />

      {filters.stale && (
        <Button variant="secondary" size="sm" icon={<LuRefreshCw aria-hidden />} onClick={filters.refresh}>มีข้อมูลใหม่ โหลดอีกครั้ง</Button>
      )}

      <Panel padded={false}>
        {loading && filters.error ? <EmptyState title="ไม่มีข้อมูลให้แสดง" />
          : loading ? <SkeletonRows label="กำลังโหลดประวัติ" />
          : visible.length === 0 ? <EmptyState icon={<LuSearchX />} title="ไม่พบคำตอบ" hint="ลองปรับหรือล้างตัวกรอง" />
          : <>
            <LogTable logs={visible} questions={questions} sortField={filters.sortField} sortDirection={filters.sortDirection}
              onSort={filters.handleSort} onEdit={actions.startEdit} onDelete={actions.deleteOne} />
            <LogCards logs={visible} questions={questions} onEdit={actions.startEdit} onDelete={actions.deleteOne} />
          </>}
      </Panel>

      {!loading && displayCount < filters.filteredCount && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" onClick={() => setDisplayCount(count => count + PAGE_SIZE)}>แสดงเพิ่ม {PAGE_SIZE} รายการ</Button>
          <Button variant="ghost" onClick={() => setDisplayCount(filters.filteredCount)}>แสดงทั้งหมด {filters.filteredCount.toLocaleString()} รายการ</Button>
        </div>
      )}

      <EditAnswerModal log={actions.editing} busy={actions.busy} onClose={actions.cancelEdit} onSave={actions.saveEdit} />
    </AdminPage>
  );
}
