import { AdminPresence } from "@/components/admin/AdminPresence";

/** 관리자 화면 공통: 화면을 떠나면 관리자 로그아웃 (AdminPresence) */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminPresence />
      {children}
    </>
  );
}
