import { getAdmin } from "@/lib/server/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 지금 사용자가 관리자인지 (화면에 관리자 페이지 버튼을 보여줄지 정할 때만 쓴다. 권한 검사는 각 관리자 API가 따로 한다) */
export async function GET() {
  return jsonNoStore({ admin: !!(await getAdmin()) });
}
