import { AdminPresence } from "@/components/admin/AdminPresence";
import { AdminGate } from "@/components/admin/AdminGate";

/** 관리자 화면 공통: 화면을 떠나면 관리자 로그아웃 (AdminPresence), 비밀번호를 친 탭에서만 열림 (AdminGate) */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminPresence />
      <AdminGate>{children}</AdminGate>
    </>
  );
}
