'use client';

import { LuUsers } from 'react-icons/lu';
import { AdminPage, BarList, Stat, StatGrid } from '@/components/admin';
import { Alert, EmptyState, Panel, SkeletonRows } from '@/components/ui';
import { ageLabel } from '@/constants/age';
import { useUserAnalytics } from '@/lib/hooks/useUserAnalytics';

const deviceNames: Record<string, string> = { mobile: 'มือถือ', tablet: 'แท็บเล็ต', desktop: 'คอมพิวเตอร์' };

export default function AnalyticsPage() {
  const { stats, error, loading } = useUserAnalytics(true);

  return <AdminPage title="ผู้ใช้งาน">
    {error ? <Alert tone="danger" title="โหลดสถิติไม่สำเร็จ">ลองรีเฟรชหน้า</Alert>
      : loading ? <>
        <StatGrid label="กำลังโหลดสรุป"><Stat label="ผู้ใช้ทั้งหมด" /><Stat label="ขนาดจอเฉลี่ย" /></StatGrid>
        <Panel padded={false}><SkeletonRows /></Panel>
      </>
      : !stats ? <Panel><EmptyState icon={<LuUsers />} title="ยังไม่มีข้อมูลผู้ใช้งาน" hint="ตัวเลขจะขึ้นเมื่อมีผู้เล่นเข้าเว็บ" /></Panel>
      : <>
        <StatGrid label="สรุป">
          <Stat label="ผู้ใช้ทั้งหมด" value={stats.total} hint="คน" />
          <Stat label="ขนาดจอเฉลี่ย" value={`${stats.avgScreenWidth}×${stats.avgScreenHeight}`} hint="พิกเซล" />
        </StatGrid>
        <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-2">
          <BarList title="ช่วงอายุ" data={stats.ageRanges} total={stats.total} format={ageLabel} />
          <BarList title="อุปกรณ์" data={stats.deviceTypes} total={stats.total} format={type => deviceNames[type] ?? type} />
          <BarList title="ระบบปฏิบัติการ" data={stats.osList} total={stats.total} />
          <BarList title="เบราว์เซอร์" data={stats.browsers} total={stats.total} />
        </div>
      </>}
  </AdminPage>;
}
