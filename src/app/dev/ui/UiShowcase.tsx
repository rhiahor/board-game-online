"use client";

import { useState } from "react";
import { LuHeart, LuPlus } from "react-icons/lu";
import {
  Alert, Badge, Button, Card, Checkbox, EmptyState, FilterTabs, Heading, IconButton, Input, Modal, NumberCards, PageShell, Panel, PlayerChip, SearchInput, Select,
  SkeletonRows, Spinner, Switch, Text, Textarea, type ButtonVariant, type Tone,
} from "@/components/ui";
import { BarList, BulkBar, Pagination, SplitBar, Stat, StatGrid } from "@/components/admin";

const variants: ButtonVariant[] = ["primary", "secondary", "outline", "ghost", "danger"];
const tones: Tone[] = ["neutral", "primary", "secondary", "success", "warning", "danger"];

export default function UiShowcase() {
  const [open, setOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState(false);
  const [on, setOn] = useState(true);
  const [tab, setTab] = useState<"all" | "active">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  return (
    <PageShell width="lg">
      <div className="space-y-8">
        <section className="space-y-2">
          <Heading level="display">Display 56</Heading>
          <Heading level="h1">หัวข้อ H1</Heading>
          <Heading level="h2">หัวข้อ H2</Heading>
          <Heading level="h3">หัวข้อ H3</Heading>
          <Text>เนื้อหา body ภาษาไทยอ่านง่าย The quick brown fox.</Text>
          <Text variant="small" tone="muted">small / muted</Text>
          <Text variant="caption" tone="subtle">caption / subtle</Text>
          <Text variant="number">42</Text>
        </section>

        <section className="flex flex-wrap gap-3">
          {variants.map((v) => (
            <Button key={v} variant={v}>{v}</Button>
          ))}
          <Button size="sm" icon={<LuPlus />}>sm</Button>
          <Button size="lg">lg</Button>
          <Button loading>loading</Button>
          <Button disabled>disabled</Button>
          <Button href="/" variant="outline">link</Button>
          <IconButton icon={<LuHeart />} label="ชอบ" />
          <Spinner />
        </section>

        <section className="flex flex-wrap gap-2">
          {tones.map((t) => (
            <Badge key={t} tone={t}>{t}</Badge>
          ))}
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>default card</Card>
          <Card variant="muted">muted card</Card>
          <Card variant="primary" interactive>primary interactive</Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Input label="ชื่อผู้เล่น" placeholder="พิมพ์ชื่อ" hint="ไม่เกิน 20 ตัวอักษร" />
          <Input label="รหัสห้อง" defaultValue="12" error="รหัสต้องมี 6 หลัก" />
          <Select label="จำนวนผู้เล่น" defaultValue="4">
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} คน</option>
            ))}
          </Select>
          <Textarea label="ข้อความ" placeholder="เขียนอะไรก็ได้" />
        </section>

        <section className="space-y-3">
          <Alert tone="info" title="วิธีเล่น">สร้างห้องหรือใส่รหัสห้อง 6 หลัก</Alert>
          <Alert tone="success">สำเร็จ</Alert>
          <Alert tone="warning">ระวัง</Alert>
          <Alert tone="danger" title="ผิดพลาด">ไม่พบห้องนี้</Alert>
        </section>

        <section className="grid gap-2 md:grid-cols-2">
          {["สมชาย", "Alice", "บี", "Dan", "เอ", "Fon", "Gus", "หนึ่ง", "Nine"].map((name, i) => (
            <PlayerChip
              key={name}
              name={name}
              colorIndex={i}
              isHost={i === 0}
              status={i % 2 ? <Badge tone="success">พร้อม</Badge> : undefined}
            />
          ))}
        </section>

        <section className="space-y-4">
          <Heading level="h2">หลังบ้าน</Heading>
          <StatGrid label="ตัวอย่างตัวเลข">
            <Stat label="กดได้" value={101} href="#" hint="มีเงา" />
            <Stat label="กดไม่ได้" value={434} hint="ไม่มีเงา" />
            <Stat label="กำลังโหลด" />
          </StatGrid>
          <SearchInput label="ค้นหา" value={search} onChange={setSearch} />
          <FilterTabs label="ตัวอย่างตัวกรอง" value={tab} onChange={setTab} options={[{ value: "all", label: "ทั้งหมด", count: 12 }, { value: "active", label: "เปิดใช้", count: 7 }]} />
          <BulkBar text="เลือก 2 ข้อ"><Button size="sm" variant="outline">เปิดใช้</Button><Button size="sm" variant="danger">ลบ</Button></BulkBar>
          <Panel title="Panel"><div className="flex items-center gap-6"><Checkbox label="ตัวอย่าง" defaultChecked /><Switch label="ตัวอย่าง" checked={on} onChange={setOn} /></div></Panel>
          <Panel padded={false}><SkeletonRows rows={2} /></Panel>
          <Panel><EmptyState title="ไม่มีข้อมูล" hint="บอกสิ่งที่ทำต่อได้" /></Panel>
          <Panel title="BarList"><BarList label="ตัวอย่าง" data={{ มือถือ: 7, คอมพิวเตอร์: 3 }} total={10} /></Panel>
          <Panel title="SplitBar"><SplitBar label="ตัวอย่าง" data={{ มือถือ: 7, คอมพิวเตอร์: 3 }} /></Panel>
          <Pagination page={page} pages={3} onChange={setPage} />
          <NumberCards busy />
        </section>

        <section className="flex gap-3">
          <Button onClick={() => setOpen(true)}>เปิด Modal</Button>
          <Button variant="outline" onClick={() => setLockedOpen(true)}>Modal ปิดไม่ได้</Button>
        </section>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="ตัวอย่าง Modal"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>ยกเลิก</Button>
            <Button onClick={() => setOpen(false)}>ตกลง</Button>
          </>
        }
      >
        <Input label="ลองพิมพ์" />
      </Modal>
      <Modal open={lockedOpen} onClose={() => setLockedOpen(false)} dismissible={false} title="ต้องเลือกก่อน">
        <Button fullWidth onClick={() => setLockedOpen(false)}>เลือกแล้ว</Button>
      </Modal>
    </PageShell>
  );
}
