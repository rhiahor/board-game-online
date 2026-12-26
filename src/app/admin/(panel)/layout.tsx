import { AdminFrame } from "@/components/admin";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <AdminFrame>{children}</AdminFrame>;
}
