'use client';

import { useState } from 'react';
import { LuUsers } from 'react-icons/lu';
import { AdminPage, BarList, SplitBar, Stat, StatGrid } from '@/components/admin';
import { Alert, EmptyState, FilterTabs, Panel, SkeletonRows } from '@/components/ui';
import { AGE_RANGES, ageLabel } from '@/constants/age';
import { useUserAnalytics } from '@/lib/hooks/useUserAnalytics';

const deviceNames: Record<string, string> = { mobile: 'มือถือ', tablet: 'แท็บเล็ต', desktop: 'คอมพิวเตอร์', unknown: 'ไม่ทราบ' };
const browserNames: Record<string, string> = { 'iOS App': 'แอป iOS อื่น', Unknown: 'ไม่ทราบ' };
const ageOrder = AGE_RANGES.map(range => range.value);
const under35 = ['0-17', '18-24', '25-34'];

const sum = (data: Record<string, number>, keys: string[]) => keys.reduce((n, key) => n + (data[key] ?? 0), 0);

export default function AnalyticsPage() {
  const { stats, error, loading } = useUserAnalytics(true);
  const [detail, setDetail] = useState<'os' | 'browser'>('os');

  const share = (count: number) => stats ? { value: `${Math.round((count / stats.total) * 100)}%`, hint: `${count.toLocaleString()} คน` } : {};
  const young = stats ? sum(stats.ageRanges, under35) : 0;
  const handheld = stats ? sum(stats.deviceTypes, ['mobile', 'tablet']) : 0;

  return <AdminPage title="ผู้ใช้งาน">
    {error ? <Alert tone="danger" title="โหลดสถิติไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>
      : !loading && !stats ? <Panel><EmptyState icon={<LuUsers />} title="ยังไม่มีข้อมูลผู้ใช้งาน" hint="ตัวเลขจะขึ้นเมื่อมีผู้เล่นเข้าเว็บ" /></Panel>
      : <>
        <StatGrid label="สรุป">
          <Stat label="ผู้ใช้ทั้งหมด" value={stats?.total} hint={stats && 'คน'} />
          <Stat label="อายุต่ำกว่า 35 ปี" {...share(young)} />
          <Stat label="ใช้มือถือหรือแท็บเล็ต" {...share(handheld)} />
        </StatGrid>
        <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-2">
          <Panel title="ช่วงอายุ" padded={!!stats}>
            {stats ? <BarList label="ช่วงอายุ" data={stats.ageRanges} total={stats.total} order={ageOrder} format={ageLabel} /> : <SkeletonRows />}
          </Panel>
          <Panel title="เล่นด้วยอะไร" padded={!!stats}>
            {stats ? <>
              <SplitBar label="อุปกรณ์" data={stats.deviceTypes} format={type => deviceNames[type] ?? type} />
              <div className="mt-5 border-t-2 border-ink pt-4">
                <FilterTabs label="เลือกรายละเอียด" value={detail} onChange={setDetail} className="mb-3"
                  options={[{ value: 'os', label: 'ระบบปฏิบัติการ' }, { value: 'browser', label: 'เบราว์เซอร์' }]} />
                {detail === 'os'
                  ? <BarList label="ระบบปฏิบัติการ" data={stats.osList} total={stats.total} format={os => os === 'Unknown' ? 'ไม่ทราบ' : os} />
                  : <BarList label="เบราว์เซอร์" data={stats.browsers} total={stats.total} format={name => browserNames[name] ?? name} />}
              </div>
            </> : <SkeletonRows />}
          </Panel>
        </div>
      </>}
  </AdminPage>;
}
