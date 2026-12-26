import { useState } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import { Button, Input, Panel, Select } from "@/components/ui";
import { AGE_RANGES } from "@/constants/age";
import type { useLogFilters } from "../hooks/useLogFilters";


type LogFiltersProps = {
  filters: ReturnType<typeof useLogFilters>;
  questions: Record<string, string>;
  loadOptions: () => void;
};

export function LogFilters({ filters: f, questions, loadOptions }: LogFiltersProps) {
  const [open, setOpen] = useState(false);
  const extra = [f.selectedAgeRange !== "all", f.minNumber, f.maxNumber, f.startDate, f.endDate].filter(Boolean).length;

  return (
    <Panel title="ตัวกรอง" actions={
      <div className="flex flex-wrap gap-2">
        {f.hasActiveFilters && <Button variant="ghost" size="sm" onClick={f.resetFilters}>ล้างตัวกรอง</Button>}
        <Button variant="outline" size="sm" icon={<LuSlidersHorizontal aria-hidden />} aria-expanded={open} aria-controls="more-filters" onClick={() => setOpen(!open)}>
          {open ? "ย่อ" : "เพิ่มเติม"}{extra > 0 && ` (${extra})`}
        </Button>
      </div>
    }>
      <div className="grid gap-4 md:grid-cols-3">
        <Select label="โจทย์" value={f.selectedQuestion} onFocus={loadOptions} onChange={e => f.setSelectedQuestion(e.target.value)}>
          <option value="all">ทั้งหมด</option>
          {Object.entries(questions).map(([id, question]) => <option key={id} value={id}>{question}</option>)}
        </Select>
        <Select label="ประเภทคำตอบ" value={f.selectedTestStatus} onChange={e => f.setSelectedTestStatus(e.target.value)}>
          <option value="all">ทั้งหมด</option>
          <option value="real">คำตอบจริง</option>
          <option value="test">คำตอบทดสอบ</option>
        </Select>
        <Select label="การแก้ไข" value={f.selectedEditStatus} onChange={e => f.setSelectedEditStatus(e.target.value)}>
          <option value="all">ทั้งหมด</option>
          <option value="edited">แก้ไขแล้ว</option>
          <option value="original">ต้นฉบับ</option>
        </Select>
      </div>
      <div id="more-filters" hidden={!open} className="mt-4 border-t-2 border-ink pt-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <Select label="ช่วงอายุ" value={f.selectedAgeRange} onChange={e => f.setSelectedAgeRange(e.target.value)}>
              <option value="all">ทั้งหมด</option>
              {AGE_RANGES.map(({ label, value }) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </div>
          <Input label="เลขตั้งแต่" type="number" inputMode="numeric" min="1" max="100" placeholder="1" value={f.minNumber} onChange={e => f.setMinNumber(e.target.value)} />
          <Input label="ถึงเลข" type="number" inputMode="numeric" min="1" max="100" placeholder="100" value={f.maxNumber} onChange={e => f.setMaxNumber(e.target.value)} />
          <div className="col-span-2 min-[360px]:col-span-1"><Input label="ตั้งแต่วันที่" type="date" value={f.startDate} onChange={e => f.setStartDate(e.target.value)} /></div>
          <div className="col-span-2 min-[360px]:col-span-1"><Input label="ถึงวันที่" type="date" value={f.endDate} onChange={e => f.setEndDate(e.target.value)} /></div>
        </div>
      </div>
    </Panel>
  );
}
