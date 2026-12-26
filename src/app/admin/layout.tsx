import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "หลังบ้าน - บอร์ดเกม",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
