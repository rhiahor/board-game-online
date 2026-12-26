import { Button } from "@/components/ui";

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="เลือกหน้า" className="flex items-center justify-center gap-4">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>ก่อนหน้า</Button>
      <span className="text-small tabular-nums">หน้า {page} / {pages}</span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>ถัดไป</Button>
    </nav>
  );
}
